<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class SiteContent extends Model
{
    public const KINDS = ['policies', 'pages', 'posts'];
    public const CATEGORIES = ['privacy', 'terms', 'cookies', 'acceptable_use', 'data_rights', 'ai_disclosure', 'retention', 'other','security','copyright','accessibility','children','transfers','subprocessors','developer','complaints','consumer'];
    protected $fillable = ['kind','locale','slug','title','body','summary','category','jurisdiction','effective_date','status','revision','published_at','post_category','author_name','featured_media'];

    protected function casts(): array
    {
        return ['effective_date'=>'date','published_at'=>'datetime','revision'=>'integer'];
    }

    public function publicUrl(): string
    {
        if ($this->kind==='policies') return route('policy.show',[$this->id,$this->slug]);
        // The built-in Contact form owns the canonical /contact URL.
        if ($this->kind==='posts' && $this->slug==='contact') return route('site.show',[$this->locale,$this->kind,$this->slug]);
        // Preserve explicit locale links and historical collisions.
        if ($this->locale!=='en' || static::reserved($this->slug)) return route('site.show',[$this->locale,$this->kind,$this->slug]);
        if ($this->kind==='posts' && self::live()->where('locale',$this->locale)->where('kind','pages')->where('slug',$this->slug)->exists()) return route('site.show',[$this->locale,$this->kind,$this->slug]);
        return route('site.flat',$this->slug);
    }

    /**
     * Public navigation: native-language pages first, with English fallbacks.
     * Contact keeps its independent canonical form link. Bound the footer size.
     */
    public static function footerPages(string $locale): \Illuminate\Support\Collection
    {
        $query = self::live()->where('kind', 'pages')->where('slug', '!=', 'contact');
        $columns = ['kind', 'locale', 'slug', 'title'];
        $pages = (clone $query)->where('locale', $locale)->orderBy('title')->orderBy('id')->limit(24)->get($columns);
        if ($locale !== 'en' && $pages->count() < 24) {
            $fallback = (clone $query)->where('locale', 'en')->whereNotIn('slug', $pages->pluck('slug'))
                ->orderBy('title')->orderBy('id')->limit(24 - $pages->count())->get($columns);
            $pages = $pages->concat($fallback);
        }
        return $pages;
    }

    public static function reserved(string $slug): bool
    {
        return in_array($slug,array_merge(array_keys(config('samith.locales',[])),[
            'dashboard','account','developer','login','register','logout','forgot-password','reset-password','support-center','support','privacy','policies','pages','posts','up','language','api','assets','storage','brand-assets','site-media','auth','email','oauth',
        ]),true);
    }

    public function scopeLive($query)
    {
        return $query->where('status','published')->where('published_at','<=',now());
    }
}
