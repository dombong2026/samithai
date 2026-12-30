<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Services\PlatformSettings;
use App\Services\SiteIntegrations;
use App\Services\SiteMedia;
use App\Services\SocialOAuth;
use App\Support\AuditTrail;
use App\Support\MailDelivery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class PlatformSettingsController extends Controller
{
    public function show(string $section)
    {
        $integrations=app(SiteIntegrations::class);
        $settings=match($section) {
            'basic'=>['logo'=>$integrations->read('brand_logo'),'favicon'=>$integrations->read('brand_favicon')],
            'auth'=>PlatformSettings::read('auth_policy',PlatformSettings::AUTH),
            'security'=>PlatformSettings::read('security_policy',PlatformSettings::SECURITY),
            'social-auth'=>collect(SocialOAuth::PROVIDERS)->mapWithKeys(fn($label,$key)=>[$key=>$integrations->read('social_'.$key)])->all(),
        };
        $events=$section==='security'?AuditEvent::select('id','action','user_id','created_at')->latest('id')->paginate(20):null;
        return view('dashboard.settings.platform',compact('section','settings','events'));
    }

    public function brand(Request $request,string $asset)
    {
        $request->validate(['image'=>['required_without:restore','nullable','file','mimes:png,jpg,jpeg,webp','max:1024'],'restore'=>['sometimes','accepted']]);
        $size=$asset==='logo'?512:64;
        $path=$request->boolean('restore')?null:SiteMedia::save($request->file('image'),'site-brand',$size,$size);
        app(SiteIntegrations::class)->save('brand_'.$asset,['path'=>$path],null);
        AuditTrail::record($request,'platform.brand.update',null,['asset'=>$asset]);
        return back()->with('success',__('site.saved'));
    }

    public function auth(Request $request)
    {
        $data=$request->validate(array_fill_keys(array_keys(PlatformSettings::AUTH),['required','boolean'])+['current_password'=>['required','current_password']]);
        unset($data['current_password']);
        app(SiteIntegrations::class)->save('auth_policy',array_map('boolval',$data),null);
        AuditTrail::record($request,'platform.auth.update',null,$data);
        return back()->with('success',__('site.saved'));
    }

    public function security(Request $request)
    {
        $data=$request->validate([
            'password_min'=>['required','integer','min:10','max:64'],
            'idle_minutes'=>['required','integer',Rule::in([0,15,30,60,120])],
            'verify_email'=>['required','boolean'],
            'current_password'=>['required','current_password'],
        ]);
        if ($request->boolean('verify_email') && (!MailDelivery::permitted() || !$request->user()->hasVerifiedEmail())) {
            throw ValidationException::withMessages(['verify_email'=>__('platform.verify_mail_first')]);
        }
        unset($data['current_password']);
        app(SiteIntegrations::class)->save('security_policy',['password_min'=>(int)$data['password_min'],'idle_minutes'=>(int)$data['idle_minutes'],'verify_email'=>(bool)$data['verify_email']],null);
        AuditTrail::record($request,'platform.security.update',null,$data);
        return back()->with('success',__('site.saved'));
    }

    public function social(Request $request,string $provider)
    {
        $data=$request->validate([
            'client_id'=>['required','string','max:255'],
            'social_client_secret'=>['nullable','string','max:2048'],
            'enabled'=>['required','boolean'],
            'remove'=>['sometimes','boolean'],
            'current_password'=>['required','current_password'],
        ]);
        $service=app(SiteIntegrations::class);
        $existing=$service->read('social_'.$provider);
        $credentials=!empty($data['social_client_secret'])?['client_secret'=>$data['social_client_secret']]:null;
        if ($request->boolean('remove') && $credentials!==null) throw ValidationException::withMessages(['social_client_secret'=>__('site.replace_or_clear')]);
        if ($request->boolean('remove')) $credentials=[];
        if ($request->boolean('enabled') && ($credentials===[] || ($credentials===null && empty($existing['configured'])))) {
            throw ValidationException::withMessages(['social_client_secret'=>__('site.credentials_required')]);
        }
        if (($existing['client_id']??null)!==$data['client_id'] && $credentials===null && !empty($existing['configured'])) {
            throw ValidationException::withMessages(['social_client_secret'=>__('platform.new_secret_required')]);
        }
        $service->save('social_'.$provider,['client_id'=>$data['client_id'],'enabled'=>$request->boolean('enabled')],$credentials);
        AuditTrail::record($request,'platform.social.update',null,['provider'=>$provider,'enabled'=>$request->boolean('enabled')]);
        return back()->with('success',__('site.saved'));
    }
}
