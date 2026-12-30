<?php

namespace App\Services;

use RuntimeException;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;
use Symfony\Component\Mailer\Transport\TransportInterface;

/** Authenticated, certificate-verified SMTP only; never connect to local or private addresses. */
class SmtpTransportFactory
{
    public const HOST_PATTERN = '/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/D';

    public static function validEndpoint(string $host,int $port,string $encryption): bool
    {
        return preg_match(self::HOST_PATTERN,$host)===1
            && (($encryption==='tls' && $port===465) || ($encryption==='starttls' && in_array($port,[587,2525],true)));
    }

    public static function publicAddress(string $ip): bool
    {
        return filter_var($ip,FILTER_VALIDATE_IP,FILTER_FLAG_IPV4|FILTER_FLAG_GLOBAL_RANGE)!==false;
    }

    protected function resolve(string $host): array
    {
        return gethostbynamel($host)?:[];
    }

    public function build(#[\SensitiveParameter] array $snapshot): TransportInterface
    {
        $settings=$snapshot['settings'];
        $credentials=$snapshot['credentials'];
        $host=$settings['host']??'';
        $port=(int)($settings['port']??0);
        $mode=$settings['encryption']??'';
        if (!self::validEndpoint($host,$port,$mode) || empty($credentials['username']) || !is_string($credentials['password']??null) || $credentials['password']==='') {
            throw new RuntimeException('SMTP configuration is not ready.');
        }
        $addresses=$this->resolve($host);
        if (!$addresses || array_filter($addresses,fn($ip)=>!self::publicAddress($ip))) {
            throw new RuntimeException('SMTP endpoint is unavailable.');
        }
        // Connect to the validated address, not a second DNS lookup. TLS still verifies the original FQDN.
        $transport=new EsmtpTransport($addresses[0],$port,$mode==='tls');
        $transport->setAutoTls(true)->setRequireTls(true);
        $transport->setUsername($credentials['username'])->setPassword($credentials['password']);
        $transport->getStream()->setTimeout(8)->setStreamOptions([
            'ssl'=>['peer_name'=>$host,'verify_peer'=>true,'verify_peer_name'=>true,'allow_self_signed'=>false,'SNI_enabled'=>true],
        ]);
        return $transport;
    }
}
