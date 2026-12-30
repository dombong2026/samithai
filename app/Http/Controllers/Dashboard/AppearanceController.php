<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\AppearanceSettings;
use App\Services\SiteIntegrations;
use App\Support\AuditTrail;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class AppearanceController extends Controller
{
    public function menu(AppearanceSettings $appearance)
    {
        return view('dashboard.appearance.menu',compact('appearance'));
    }

    public function footer(AppearanceSettings $appearance)
    {
        return view('dashboard.appearance.footer',compact('appearance'));
    }

    public function save(Request $request,string $slot)
    {
        $request->validate(['reset'=>['sometimes','boolean']]);
        if ($request->boolean('reset')) {
            $settings=['custom'=>false];
        } else {
            $rules=[
                'items'=>['sometimes','array','max:'.AppearanceSettings::MAX_ITEMS],
                'items.*'=>['array:label,label_km,url'],
                'items.*.label'=>['required','string','max:100'],
                'items.*.label_km'=>['nullable','string','max:100'],
                'items.*.url'=>['required','string','max:2048'],
            ];
            if ($slot==='footer') {
                $rules['copyright']=['required','string','max:180'];
                $rules['copyright_km']=['nullable','string','max:180'];
                $rules['social']=['required','array:'.implode(',',array_keys(config('public_site.social_links',[])))];
                $rules['social.*']=['nullable','string','max:2048'];
            }
            $data=$request->validate($rules);
            foreach ($data['items']??[] as $i=>$item) {
                if (!AppearanceSettings::allowedUrl($item['url'])) throw ValidationException::withMessages(['items.'.$i.'.url'=>__('appearance.invalid_url')]);
            }
            $settings=['custom'=>true,'items'=>array_values($data['items']??[])];
            if ($slot==='footer') {
                $social=[];
                foreach (config('public_site.social_links',[]) as $network=>$unused) {
                    $url=$data['social'][$network]??null;
                    if ($url!==null && !AppearanceSettings::allowedUrl($url,true)) throw ValidationException::withMessages(['social.'.$network=>__('appearance.invalid_social')]);
                    $social[$network]=$url;
                }
                $settings += ['copyright'=>$data['copyright'],'copyright_km'=>$data['copyright_km']??null,'social'=>$social];
            }
        }
        app(SiteIntegrations::class)->save('appearance_'.$slot,$settings,null);
        AuditTrail::record($request,'appearance.update',null,['slot'=>$slot,'items'=>count($settings['items']??[]),'reset'=>!$settings['custom']]);
        return redirect()->route($slot==='footer'?'dashboard.appearance.footer':'dashboard.appearance.menu')->with('success',__('site.saved'));
    }
}
