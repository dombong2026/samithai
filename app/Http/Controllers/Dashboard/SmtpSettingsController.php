<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\SmtpSettings;
use App\Services\SmtpTransportFactory;
use App\Support\AuditTrail;
use App\Support\MailDelivery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class SmtpSettingsController extends Controller
{
    public function show(Request $request,SmtpSettings $smtp)
    {
        $settings=$smtp->read();
        return view('dashboard.settings.smtp',[
            'settings'=>$settings,
            'serverPermitted'=>MailDelivery::serverPermitted(),
            'canActivate'=>$smtp->canActivate($settings,$request->user()->id),
        ]);
    }

    public function save(Request $request,SmtpSettings $smtp)
    {
        if (is_string($request->input('smtp_host'))) $request->merge(['smtp_host'=>strtolower(trim($request->input('smtp_host')))]);
        $data=$request->validate([
            'smtp_host'=>['required','string','max:253','regex:'.SmtpTransportFactory::HOST_PATTERN],
            'smtp_port'=>['required','integer',Rule::in([465,587,2525])],
            'smtp_encryption'=>['required','string',Rule::in(['tls','starttls'])],
            'smtp_username'=>['nullable','string','max:320','regex:/^[^\x00-\x1f\x7f]+$/D','required_with:smtp_password'],
            'smtp_password'=>['nullable','string','max:2048','regex:/^[^\x00-\x1f\x7f]+$/D','required_with:smtp_username'],
            'smtp_from_address'=>['required','string','email:rfc','max:190'],
            'smtp_from_name'=>['required','string','max:100','regex:/^[^\x00-\x1f\x7f]+$/D'],
            'current_password'=>['required','current_password'],
        ]);
        if (!MailDelivery::validSender($data['smtp_from_address'])) {
            throw ValidationException::withMessages(['smtp_from_address'=>__('smtp.sender_invalid')]);
        }
        $credentials=isset($data['smtp_username'],$data['smtp_password'])?['username'=>$data['smtp_username'],'password'=>$data['smtp_password']]:null;
        $smtp->saveDraft([
            'host'=>$data['smtp_host'],'port'=>(int)$data['smtp_port'],'encryption'=>$data['smtp_encryption'],
            'from_address'=>$data['smtp_from_address'],'from_name'=>$data['smtp_from_name'],
        ],$credentials);
        AuditTrail::record($request,'platform.smtp.save',null,['credentials_changed'=>$credentials!==null]);
        return redirect()->route('dashboard.settings.smtp')->with('success',__('smtp.saved'));
    }

    public function test(Request $request,SmtpSettings $smtp,SmtpTransportFactory $factory)
    {
        $request->validate(['current_password'=>['required','current_password']]);
        $ok=$smtp->test($request->user()->id,$request->user()->email,$factory);
        AuditTrail::record($request,'platform.smtp.test',null,['success'=>$ok]);
        $response=redirect()->route('dashboard.settings.smtp');
        return $ok?$response->with('success',__('smtp.test_accepted')):$response->withErrors(['smtp'=>__('smtp.test_failed')]);
    }

    public function activate(Request $request,SmtpSettings $smtp)
    {
        $request->validate(['received'=>['required','accepted'],'current_password'=>['required','current_password']]);
        $smtp->activate($request->user()->id);
        AuditTrail::record($request,'platform.smtp.activate');
        return redirect()->route('dashboard.settings.smtp')->with('success',__('smtp.activated'));
    }

    public function disable(Request $request,SmtpSettings $smtp)
    {
        $request->validate(['current_password'=>['required','current_password']]);
        $smtp->disable();
        AuditTrail::record($request,'platform.smtp.disable');
        return redirect()->route('dashboard.settings.smtp')->with('success',__('smtp.disabled'));
    }

    public function clear(Request $request,SmtpSettings $smtp)
    {
        $request->validate(['confirm_clear'=>['required','accepted'],'current_password'=>['required','current_password']]);
        $smtp->clear();
        AuditTrail::record($request,'platform.smtp.clear');
        return redirect()->route('dashboard.settings.smtp')->with('success',__('smtp.cleared'));
    }
}
