<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

final class SocialOAuth
{
    public const PROVIDERS=['google'=>'Google','github'=>'GitHub'];
    private const ENDPOINTS=[
        'google'=>['https://accounts.google.com/o/oauth2/v2/auth','https://oauth2.googleapis.com/token','openid email profile'],
        'github'=>['https://github.com/login/oauth/authorize','https://github.com/login/oauth/access_token','read:user user:email'],
    ];

    public static function available(): array
    {
        return array_filter(self::PROVIDERS,function($label,$provider) {
            $s=PlatformSettings::read('social_'.$provider);
            return !empty($s['enabled']) && !empty($s['configured']) && !empty($s['client_id']);
        },ARRAY_FILTER_USE_BOTH);
    }

    public static function callback(string $provider): string
    {
        return rtrim(config('app.url'),'/').'/auth/social/'.$provider.'/callback';
    }

    public function authorize(string $provider,string $state,string $verifier): string
    {
        $snapshot=$this->snapshot($provider);
        [$url,,$scope]=self::ENDPOINTS[$provider];
        return $url.'?'.http_build_query([
            'client_id'=>$snapshot['settings']['client_id'],'redirect_uri'=>self::callback($provider),
            'scope'=>$scope,'response_type'=>'code','state'=>$state,
            'code_challenge'=>rtrim(strtr(base64_encode(hash('sha256',$verifier,true)),'+/','-_'),'='),
            'code_challenge_method'=>'S256',
        ],'','&',PHP_QUERY_RFC3986);
    }

    public function snapshot(string $provider): array
    {
        if (!isset(self::PROVIDERS[$provider])) throw new RuntimeException('Unknown provider');
        $snapshot=app(SiteIntegrations::class)->storageSnapshot('social_'.$provider);
        if (empty($snapshot['settings']['enabled']) || empty($snapshot['settings']['client_id']) || empty($snapshot['credentials']['client_secret'])) throw new RuntimeException('Provider disabled');
        return $snapshot;
    }

    public function identity(string $provider,string $code,string $verifier,string $version): array
    {
        $snapshot=$this->snapshot($provider);
        if (!hash_equals($version,$snapshot['version'])) throw new RuntimeException('Provider configuration changed');
        $http=Http::acceptJson()->connectTimeout(5)->timeout(15)->withOptions(['allow_redirects'=>false]);
        $token=$http->asForm()->post(self::ENDPOINTS[$provider][1],[
            'client_id'=>$snapshot['settings']['client_id'],'client_secret'=>$snapshot['credentials']['client_secret'],
            'code'=>$code,'code_verifier'=>$verifier,'grant_type'=>'authorization_code','redirect_uri'=>self::callback($provider),
        ]);
        $access=$token->json('access_token');
        if (!$token->successful() || !is_string($access) || $access==='') throw new RuntimeException('Token exchange failed');
        $api=Http::acceptJson()->withToken($access)->connectTimeout(5)->timeout(15)->withOptions(['allow_redirects'=>false]);
        if ($provider==='google') {
            $r=$api->get('https://openidconnect.googleapis.com/v1/userinfo');
            $identity=$r->json();
            if (!$r->successful() || ($identity['email_verified']??false)!==true) throw new RuntimeException('Verified email required');
            $result=['subject'=>$identity['sub']??null,'email'=>$identity['email']??null,'name'=>$identity['name']??null];
        } else {
            $r=$api->get('https://api.github.com/user');
            $emails=$api->get('https://api.github.com/user/emails');
            if (!$r->successful() || !$emails->successful() || !is_array($emails->json())) throw new RuntimeException('User information unavailable');
            $email=collect($emails->json())->first(fn($row)=>is_array($row) && ($row['primary']??false)===true && ($row['verified']??false)===true);
            $result=['subject'=>(string)$r->json('id'),'email'=>$email['email']??null,'name'=>$r->json('name')?:$r->json('login')];
        }
        if (!is_string($result['subject']) || $result['subject']==='' || strlen($result['subject'])>191
            || !is_string($result['email']) || strlen($result['email'])>190 || !filter_var($result['email'],FILTER_VALIDATE_EMAIL)) throw new RuntimeException('Verified identity unavailable');
        $result['email']=strtolower(trim($result['email']));
        $result['name']=is_string($result['name'])?mb_substr(trim($result['name']),0,100):'';
        return $result;
    }
}
