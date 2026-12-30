<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\ManagedCloudFiles;
use App\Services\SiteIntegrations;
use App\Support\AuditTrail;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class CloudFilesController extends Controller
{
    public function index(ManagedCloudFiles $files,SiteIntegrations $settings)
    {
        return view('dashboard.settings.files',[
            'files'=>$files->query(null)->latest()->paginate(20),
            'providers'=>$files->verified(),
            'policy'=>$settings->read('storage_file_policy')['provider']??'none',
        ]);
    }

    public function store(Request $request,ManagedCloudFiles $files)
    {
        $data=$request->validate(['provider'=>['required',Rule::in(array_keys(SiteIntegrations::STORAGE))],'file'=>ManagedCloudFiles::rules()]);
        $row=$files->upload($data['file'],(int)$request->user()->id,$data['provider']);
        AuditTrail::record($request,'site.files.upload',null,['id'=>$row->id,'provider'=>$row->provider,'bytes'=>(int)$row->bytes]);
        return redirect()->route('dashboard.settings.files.index')->with('success',__('site.files_uploaded'));
    }

    public function policy(Request $request,ManagedCloudFiles $files)
    {
        $data=$request->validate(['provider'=>['required',Rule::in(['none',...array_keys(SiteIntegrations::STORAGE)])]]);
        $files->setPolicy($data['provider']);
        AuditTrail::record($request,'site.files.policy',null,['provider'=>$data['provider']]);
        return redirect()->route('dashboard.settings.files.index')->with('success',__('site.saved'));
    }

    public function download(string $file,ManagedCloudFiles $files)
    {
        return $files->download($file,null);
    }

    public function destroy(Request $request,string $file,ManagedCloudFiles $files)
    {
        $request->validate(['confirm_delete'=>['accepted']]);
        $files->delete($file,null);
        AuditTrail::record($request,'site.files.delete',null,['id'=>$file]);
        return redirect()->route('dashboard.settings.files.index')->with('success',__('site.files_deleted'));
    }
}
