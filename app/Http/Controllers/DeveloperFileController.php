<?php

namespace App\Http\Controllers;

use App\Services\ManagedCloudFiles;
use Illuminate\Http\Request;

final class DeveloperFileController extends Controller
{
    private function owner(Request $request): int
    {
        $owner=$request->attributes->get('samith_developer_user_id');
        abort_unless(is_int($owner) && $owner>0,401);
        return $owner;
    }

    public function capabilities(Request $request,ManagedCloudFiles $files)
    {
        $owner=$this->owner($request);
        $provider=$files->developerProvider();
        return response()->json(['files'=>['uploads_enabled'=>$provider!==null,'provider'=>$provider,
            'max_bytes'=>ManagedCloudFiles::MAX_BYTES,'max_files'=>ManagedCloudFiles::MAX_FILES,
            'used_files'=>$files->query($owner)->count(),'types'=>['pdf','txt','md','csv','png','jpg','jpeg','webp']]]);
    }

    public function index(Request $request,ManagedCloudFiles $files)
    {
        $page=$files->query($this->owner($request))->latest()->paginate(20);
        return response()->json(['data'=>$page->getCollection()->map(fn($row)=>$files->describe($row)),
            'page'=>$page->currentPage(),'last_page'=>$page->lastPage(),'total'=>$page->total()]);
    }

    public function store(Request $request,ManagedCloudFiles $files)
    {
        $owner=$this->owner($request);
        abort_unless($files->developerProvider()!==null,403,'Developer file uploads are disabled.');
        $data=$request->validate(['file'=>ManagedCloudFiles::rules()]);
        return response()->json($files->describe($files->upload($data['file'],$owner,null,true)),201);
    }

    public function show(Request $request,string $file,ManagedCloudFiles $files)
    {
        return response()->json($files->describe($files->find($file,$this->owner($request))));
    }

    public function download(Request $request,string $file,ManagedCloudFiles $files)
    {
        return $files->download($file,$this->owner($request));
    }

    public function destroy(Request $request,string $file,ManagedCloudFiles $files)
    {
        $files->delete($file,$this->owner($request));
        return response()->noContent();
    }
}
