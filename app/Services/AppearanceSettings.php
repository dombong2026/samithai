<?php

namespace App\Services;

use App\Models\SiteContent;
use Illuminate\Support\Facades\Schema;

final class AppearanceSettings
{
    public const MENUS = ['main_guest','main_member','vertical_guest','vertical_member','footer'];
    public const MAX_ITEMS = 32;

    public function settings(string $slot): array
    {
        return Schema::hasTable('site_integration_settings')
            ? app(SiteIntegrations::class)->read('appearance_'.$slot) : [];
    }

    public static function allowedUrl(?string $url, bool $externalOnly = false): bool
    {
        if (!$url || strlen($url)>2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) return false;
        if (!$externalOnly && str_starts_with($url,'/') && !str_starts_with($url,'//')) {
            // Reject encoded control characters, backslashes and protocol-relative redirects.
            $decoded=rawurldecode($url);
            return !str_starts_with($decoded,'//') && !preg_match('/[\x00-\x1f\x7f\\\\]/',$decoded);
        }
        if (!filter_var($url,FILTER_VALIDATE_URL)) return false;
        $parts=parse_url($url);
        return ($parts['scheme']??'')==='https' && !empty($parts['host']) && !isset($parts['user']) && !isset($parts['pass']);
    }

    private function link(string $name, string $route, string $icon='pages'): array
    {
        return ['label'=>__($name),'url'=>route($route),'icon'=>$icon];
    }

    public function defaults(string $slot): array
    {
        $main=[$this->link('site.manager_policies','policies.index','policies'),$this->link('site.public_posts','posts.index')];
        if (str_starts_with($slot,'main_')) return $main;
        $pages=Schema::hasTable('site_contents') ? SiteContent::footerPages(app()->getLocale())->map(fn($page)=>[
            'label'=>$page->title,'url'=>$page->publicUrl(),'icon'=>'pages','lang'=>$page->locale,
        ])->all() : [];
        if ($slot==='footer') return [...$pages,$this->link('public_site.contact','contact.show','mail'),$this->link('ui.privacy','privacy','policies')];
        return [$this->link('ui.support','support.center','support'),$this->link('ui.privacy','privacy','policies'),...$main,...$pages];
    }

    public function editable(string $slot): array
    {
        $stored=$this->settings($slot);
        return !empty($stored['custom']) ? ($stored['items']??[]) : array_map(fn($item)=>[...$item,'url'=>parse_url($item['url'],PHP_URL_PATH)],$this->defaults($slot));
    }

    public function links(string $slot): array
    {
        $stored=$this->settings($slot);
        if (empty($stored['custom'])) return array_map(fn($item)=>[...$item,'lang'=>$item['lang']??null],$this->defaults($slot));
        $links=[];
        foreach ($stored['items']??[] as $item) {
            if (!self::allowedUrl($item['url']??null)) continue;
            $label=app()->getLocale()==='km' && !empty($item['label_km']) ? $item['label_km'] : ($item['label']??'');
            if ($label==='') continue;
            $links[]=['url'=>$item['url'],'label'=>$label,'icon'=>$item['icon']??'pages','lang'=>$item['lang']??null];
        }
        return $links;
    }

    public function audience(string $placement): string
    {
        return $placement.'_'.(auth()->check()?'member':'guest');
    }

    public function copyright(): string
    {
        $settings=$this->settings('footer');
        return app()->getLocale()==='km' && !empty($settings['copyright_km']) ? $settings['copyright_km'] : ($settings['copyright']??__('public_site.copyright'));
    }

    public function social(): array
    {
        $settings=$this->settings('footer');
        $networks=config('public_site.social_links',[]);
        foreach ($networks as $key=>&$network) {
            if (isset($settings['social']) && array_key_exists($key,$settings['social'])) $network['url']=$settings['social'][$key];
            if (!self::allowedUrl($network['url']??null,true)) $network['url']=null;
        }
        unset($network);
        return $networks;
    }
}
