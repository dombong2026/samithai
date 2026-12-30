<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\SiteContent;
use App\Services\SiteMedia;
use App\Support\AuditTrail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class SiteContentController extends Controller
{
    public function index(string $kind)
    {
        return view('dashboard.content.index', ['kind'=>$kind,'items'=>SiteContent::where('kind',$kind)->latest('updated_at')->paginate(30)]);
    }

    public function preview(Request $request)
    {
        $data=$request->validate(['body'=>['nullable','string','max:100000']]);
        return response()->json(['html'=>\Illuminate\Support\Str::markdown($data['body']??'', ['html_input'=>'strip','allow_unsafe_links'=>false])])->header('Cache-Control','private, no-store');
    }

    public function templates(Request $request)
    {
        $templates=require config_path('policy_templates.php');
        $legacy=require config_path('policy_templates_legacy.php');
        [$count,$expanded]=DB::transaction(function () use ($templates,$legacy) {
            $count=0; $expanded=0;
            foreach ($templates as $slug=>$template) {
                $item=SiteContent::where(['kind'=>'policies','locale'=>'en','slug'=>$slug])->lockForUpdate()->first();
                if (!$item) {
                    SiteContent::create(['kind'=>'policies','locale'=>'en','slug'=>$slug,...$template,'status'=>'draft','revision'=>1]);
                    $count++;
                } elseif (isset($legacy[$slug]) && $item->status==='draft' && $item->revision===1
                    && $item->published_at===null && $item->effective_date===null && $item->jurisdiction===null
                    && $item->body===$legacy[$slug]['body'] && $item->title===$legacy[$slug]['title']
                    && $item->summary===$legacy[$slug]['summary'] && $item->category===$legacy[$slug]['category']) {
                    $item->update(['body'=>$template['body'],'revision'=>2]);
                    $expanded++;
                }
            }
            return [$count,$expanded];
        });
        AuditTrail::record($request,'site.policy.templates',null,['created'=>$count,'expanded'=>$expanded]);
        return back()->with('success',__('console.templates_added',['count'=>$count,'expanded'=>$expanded]));
    }

    public function create(string $kind)
    {
        return view('dashboard.content.form', ['kind'=>$kind,'item'=>new SiteContent(['locale'=>app()->getLocale()]),'versions'=>collect()]);
    }

    public function edit(string $kind, int $content)
    {
        $item = $this->find($kind,$content);
        $versions = DB::table('site_content_versions')->where('content_id',$item->id)->latest('revision')->paginate(20);
        return view('dashboard.content.form', compact('kind','item','versions'));
    }

    public function store(Request $request, string $kind)
    {
        return $this->save($request,$kind,null);
    }

    public function update(Request $request, string $kind, int $content)
    {
        return $this->save($request,$kind,$content);
    }

    private function save(Request $request, string $kind, ?int $id)
    {
        $item = DB::transaction(function () use ($request,$kind,$id) {
            $item = $id ? SiteContent::where('kind',$kind)->whereKey($id)->lockForUpdate()->firstOrFail() : new SiteContent(['kind'=>$kind,'revision'=>0]);
            $data = $request->validate([
                'locale'=>['required',Rule::in(array_keys(config('samith.locales')))],
                'slug'=>['required','string','max:120','regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',Rule::unique('site_contents','slug')->where(fn ($q)=>$q->where('kind',$kind)->where('locale',is_string($request->input('locale'))?$request->input('locale'):''))->ignore($item->id)],
                'title'=>['required','string','max:200'],
                'summary'=>['nullable','string','max:500'],
                'body'=>['required','string','max:100000'],
                'category'=>[$kind==='policies'?'required':'prohibited',Rule::in(SiteContent::CATEGORIES)],
                'jurisdiction'=>[$kind==='policies'?'nullable':'prohibited','string','max:120'],
                'effective_date'=>[$kind==='policies'?'nullable':'prohibited','date_format:Y-m-d'],
                'post_category'=>[$kind==='posts'?'nullable':'prohibited','string','max:100'],
                'author_name'=>[$kind==='posts'?'nullable':'prohibited','string','max:100'],
                'featured_image'=>[$kind==='posts'?'nullable':'prohibited','file','mimes:png,jpg,jpeg,webp','max:5120'],
                'action'=>['required',Rule::in(['draft','publish'])],
                'revision'=>['required','integer','min:0'],
            ]);
            if ((int)$data['revision'] !== (int)$item->revision) throw ValidationException::withMessages(['revision'=>__('site.stale')]);
            if ($kind!=='policies' && $data['locale']==='en' && $data['action']==='publish' && SiteContent::live()->where('locale','en')->where('slug',$data['slug'])->where('kind',$kind==='pages'?'posts':'pages')->exists()) throw ValidationException::withMessages(['slug'=>__('platform.reserved_slug')]);
            if ($kind!=='policies' && SiteContent::reserved($data['slug'])) throw ValidationException::withMessages(['slug'=>__('platform.reserved_slug')]);
            if ($kind==='posts' && $request->hasFile('featured_image')) $data['featured_media']=SiteMedia::save($request->file('featured_image'),'site-media',1920,1080);
            unset($data['featured_image']);
            $publish = $data['action']==='publish';
            if ($publish && $kind==='policies' && str_contains($data['body'],'[VERIFY:')) throw ValidationException::withMessages(['body'=>__('platform.complete_template')]);
            unset($data['action'],$data['revision']);
            $item->fill($data);
            $item->revision++;
            $item->status = $publish?'published':'draft';
            $item->published_at = $publish?now():null;
            $item->save();
            if ($publish) {
                DB::table('site_content_versions')->insert(['content_id'=>$item->id,'revision'=>$item->revision,'snapshot'=>json_encode($item->toArray(),JSON_THROW_ON_ERROR),'created_at'=>now()]);
            }
            AuditTrail::record($request,$publish?'site.content.publish':'site.content.draft',$item,['kind'=>$kind,'revision'=>$item->revision]);
            return $item;
        });
        return redirect()->route('dashboard.content.edit',[$kind,$item->id])->with('success',__('site.saved'));
    }

    public function version(string $kind, int $content, int $revision)
    {
        $item = $this->find($kind,$content);
        $version = DB::table('site_content_versions')->where('content_id',$item->id)->where('revision',$revision)->first();
        abort_unless($version,404);
        return view('dashboard.content.version',['kind'=>$kind,'item'=>$item,'snapshot'=>json_decode($version->snapshot,true,512,JSON_THROW_ON_ERROR)]);
    }

    public function archive(Request $request, string $kind, int $content)
    {
        DB::transaction(function () use ($request,$kind,$content) {
            $item = SiteContent::where('kind',$kind)->whereKey($content)->lockForUpdate()->firstOrFail();
            $item->update(['status'=>'archived','published_at'=>null,'revision'=>$item->revision+1]);
            AuditTrail::record($request,'site.content.archive',$item,['kind'=>$kind]);
        });
        return redirect()->route('dashboard.content.index',$kind)->with('success',__('site.saved'));
    }

    private function find(string $kind,int $id): SiteContent
    {
        return SiteContent::where('kind',$kind)->whereKey($id)->firstOrFail();
    }
}
