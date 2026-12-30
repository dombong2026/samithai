<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PlatformSettings;
use App\Services\SocialOAuth;
use App\Support\AuditTrail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

final class SocialAuthController extends Controller
{
    public function start(Request $request,SocialOAuth $oauth)
    {
        abort_unless(PlatformSettings::auth('public_login'),404);
        $provider=$request->validate(['provider'=>['required','in:google,github']])['provider'];
        return $this->begin($request,$oauth,$provider,null);
    }

    public function link(Request $request,SocialOAuth $oauth)
    {
        $data=$request->validate(['provider'=>['required','in:google,github'],'current_password'=>['required','current_password']]);
        return $this->begin($request,$oauth,$data['provider'],$request->user()->id);
    }

    private function begin(Request $request,SocialOAuth $oauth,string $provider,?int $userId)
    {
        abort_unless(isset(SocialOAuth::available()[$provider]),404);
        $state=Str::random(64);
        $verifier=Str::random(96);
        $request->session()->put('social_oauth',[
            'state'=>$state,'verifier'=>$verifier,'provider'=>$provider,'expires'=>time()+300,
            'user_id'=>$userId,'version'=>$oauth->snapshot($provider)['version'],
        ]);
        return redirect()->away($oauth->authorize($provider,$state,$verifier));
    }

    public function callback(Request $request,SocialOAuth $oauth,string $provider)
    {
        $pending=$request->session()->pull('social_oauth');
        $linkedUser=$pending['user_id']??null;
        $target=$linkedUser?'account.settings':'login';
        $fail=fn()=>redirect()->route($target)->withErrors(['social'=>__('platform.social_failed')]);
        if (!is_array($pending) || $pending['provider']!==$provider || $pending['expires']<time()
            || !is_string($request->query('state')) || !hash_equals($pending['state'],$request->query('state'))
            || !is_string($request->query('code')) || strlen($request->query('code'))>4096
            || ($linkedUser!==null && (int)($request->user()?->id)!==(int)$linkedUser)
            || ($linkedUser===null && ($request->user() || !PlatformSettings::auth('public_login')))) return $fail();
        try {
            $profile=$oauth->identity($provider,$request->query('code'),$pending['verifier'],$pending['version']);
            $user=DB::transaction(function () use ($profile,$provider,$linkedUser,$request) {
                $identity=DB::table('social_identities')->where('provider',$provider)->where('subject',$profile['subject'])->lockForUpdate()->first();
                if ($linkedUser!==null) {
                    $owner=User::whereKey($linkedUser)->lockForUpdate()->firstOrFail();
                    if (strtolower($owner->email)!==$profile['email'] || ($identity && (int)$identity->user_id!==(int)$linkedUser)) throw new \RuntimeException('Identity conflict');
                    if (!$identity) DB::table('social_identities')->insert(['provider'=>$provider,'subject'=>$profile['subject'],'user_id'=>$owner->id,'created_at'=>now(),'updated_at'=>now()]);
                    AuditTrail::record($request,'auth.social.link',$owner,['provider'=>$provider]);
                    return $owner;
                }
                if ($identity) {
                    $owner=User::findOrFail($identity->user_id);
                    // The linked subject is authoritative: do not silently change the local email.
                    return $owner;
                }
                if (!PlatformSettings::auth('registration') || User::where('email',$profile['email'])->exists()) throw new \RuntimeException('Existing account must link explicitly');
                $owner=User::create(['name'=>$profile['name']?:'Samith AI user','email'=>$profile['email'],'password'=>Str::random(64)]);
                $owner->forceFill(['email_verified_at'=>now()])->save();
                DB::table('social_identities')->insert(['provider'=>$provider,'subject'=>$profile['subject'],'user_id'=>$owner->id,'created_at'=>now(),'updated_at'=>now()]);
                return $owner;
            });
            if ($linkedUser!==null) return redirect()->route($target)->with('success',__('platform.social_linked'));
            Auth::login($user);
            $request->session()->regenerate();
            AuditTrail::record($request,'auth.social.login',$user,['provider'=>$provider]);
            return redirect()->intended(route('home'));
        } catch (Throwable) {
            // Never include upstream tokens, authorization codes or response bodies in errors.
            return $fail();
        }
    }

    public function unlink(Request $request,string $provider)
    {
        $request->validate(['current_password'=>['required','current_password']]);
        DB::table('social_identities')->where('provider',$provider)->where('user_id',$request->user()->id)->delete();
        AuditTrail::record($request,'auth.social.unlink',$request->user(),['provider'=>$provider]);
        return back()->with('success',__('site.saved'));
    }
}
