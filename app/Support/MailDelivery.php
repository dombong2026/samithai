<?php

namespace App\Support;

use App\Services\SmtpSettings;
use App\Services\SmtpTransportFactory;
use Throwable;

final class MailDelivery
{
    private const MANAGED='samith_admin_smtp';

    public static function validSender(string $from): bool
    {
        return filter_var($from,FILTER_VALIDATE_EMAIL)!==false
            && !str_ends_with(strtolower($from),'@example.com')
            && !str_ends_with(strtolower($from),'@example.test')
            && !str_ends_with(strtolower($from),'.invalid');
    }

    /** Keep the original hosted mail gate independent of dashboard configuration. */
    public static function serverPermitted(): bool
    {
        if (!config('samith.email_delivery_enabled')) return false;
        $mailer=(string)config('mail.default');
        if (!in_array($mailer,['smtp','ses','postmark','resend','mailgun'],true)) return false;
        if (!self::validSender((string)config('mail.from.address'))) return false;
        if ($mailer==='smtp') {
            $host=(string)config('mail.mailers.smtp.host');
            if ($host==='' || $host==='127.0.0.1' || $host==='localhost') return false;
        }
        return true;
    }

    /** An explicit, inbox-confirmed dashboard SMTP configuration can replace the server default. */
    public static function permitted(): bool
    {
        try {
            return app(SmtpSettings::class)->activeSnapshot()!==null || self::serverPermitted();
        } catch (Throwable) { return false; }
    }

    /**
     * Dispatch synchronous account messages only to a permitted mailer. Use an isolated,
     * temporary named mailer so environment settings, credentials, and unrelated mail stay unchanged.
     * Never leak SMTP diagnostics, reset tokens, or verification links into logs on failure.
     */
    public static function send(callable $dispatch): bool
    {
        try {
            $snapshot=app(SmtpSettings::class)->activeSnapshot();
            if ($snapshot===null) {
                if (!self::serverPermitted()) return false;
                $dispatch();
                return true;
            }
            $manager=app('mail.manager');
            $name=self::MANAGED;
            $key='mail.mailers.'.$name;
            $oldDefault=config('mail.default');
            $oldMailer=config($key);
            $settings=$snapshot['settings'];
            try {
                $manager->purge($name);
                $manager->extend($name,fn(array $config)=>app(SmtpTransportFactory::class)->build($snapshot));
                config(['mail.default'=>$name,$key=>[
                    'transport'=>$name,
                    'from'=>['address'=>$settings['from_address'],'name'=>$settings['from_name']],
                ]]);
                $dispatch();
                return true;
            } finally {
                // Discard both the transport and the callback holding the decrypted snapshot.
                $manager->purge($name);
                $manager->extend($name,static fn()=>throw new \RuntimeException('SMTP route not active.'));
                config(['mail.default'=>$oldDefault,$key=>$oldMailer]);
            }
        } catch (Throwable) {
            return false;
        }
    }
}
