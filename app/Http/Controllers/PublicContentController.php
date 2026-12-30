<?php

namespace App\Http\Controllers;

use App\Models\SiteContent;
use App\Services\SiteMedia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class PublicContentController extends Controller
{
    public function publicIndex(string $kind)
    {
        return $this->index(app()->getLocale(),$kind);
    }

    public function index(string $locale, string $kind)
    {
        $query=SiteContent::live()->where('locale',$locale)->where('kind',$kind);
        if ($kind==='posts' && is_string(request('category')) && mb_strlen(request('category'))<=100) $query->where('post_category',request('category'));
        if ($kind==='policies') {
            if (is_string(request('category')) && in_array(request('category'),SiteContent::CATEGORIES,true)) $query->where('category',request('category'));
            if (is_string(request('q')) && mb_strlen(request('q'))<=100 && trim(request('q'))!=='') {
                $term='%'.str_replace(['%','_'],['\\%','\\_'],trim(request('q'))).'%';
                $query->where(fn($q)=>$q->where('title','like',$term)->orWhere('summary','like',$term));
            }
        }
        $categories=$kind==='posts'
            ? SiteContent::live()->where('kind','posts')->where('locale',$locale)->whereNotNull('post_category')
                ->select('post_category')->distinct()->orderBy('post_category')->limit(100)->pluck('post_category')
            : collect();
        $items=$query->latest('published_at')->orderByDesc('id')->paginate(24)->withQueryString();
        return view('site.index',compact('kind','items','categories'));
    }

    public function show(string $locale, string $kind, string $slug)
    {
        return $this->display(SiteContent::live()->where(compact('locale','kind','slug'))->firstOrFail());
    }

    public function policy(int $policyId, ?string $slug=null)
    {
        $item=SiteContent::live()->where('kind','policies')->findOrFail($policyId);
        if ($slug!==$item->slug) return redirect()->route('policy.show',[$item->id,$item->slug]);
        app()->setLocale($item->locale);
        return $this->display($item);
    }

    public function flat(string $slug)
    {
        $items=SiteContent::live()->whereIn('kind',['pages','posts'])->where('slug',$slug)
            ->whereIn('locale',array_unique([app()->getLocale(),'en']))
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END',[app()->getLocale()])
            ->orderByRaw("CASE WHEN kind = 'pages' THEN 0 ELSE 1 END");
        $item=$items->firstOrFail();
        app()->setLocale($item->locale);
        return $this->display($item);
    }

    public function image(int $content)
    {
        $item=SiteContent::live()->where('kind','posts')->findOrFail($content);
        abort_unless($item->featured_media,404);
        return SiteMedia::response($item->featured_media,'site-media');
    }

    public function brand(string $asset)
    {
        $path=app(\App\Services\SiteIntegrations::class)->read('brand_'.$asset)['path']??null;
        if (!$path) return response()->file(public_path($asset.'.svg'),['Content-Type'=>'image/svg+xml','Cache-Control'=>'no-cache']);
        return SiteMedia::response($path,'site-brand');
    }

    public function feedback(Request $request, int $content)
    {
        $item=SiteContent::live()->where('kind','posts')->findOrFail($content);
        $data=$request->validate(['helpful'=>['required','boolean'],'note'=>['nullable','string','max:1000']]);
        DB::table('site_post_feedback')->upsert([[
            'content_id'=>$item->id,'user_id'=>$request->user()->id,
            'helpful'=>(bool)$data['helpful'],'note'=>$data['note']??null,'created_at'=>now(),'updated_at'=>now(),
        ]],['content_id','user_id'],['helpful','note','updated_at']);
        return back()->with('success',__('platform.feedback_saved'));
    }

    public function privacy()
    {
        $item = SiteContent::live()->where('kind','policies')->where('category','privacy')
            ->where('locale',app()->getLocale())->orderByRaw("CASE WHEN slug = 'privacy-policy' THEN 0 ELSE 1 END")->latest('published_at')->first();
        return $item ? redirect()->to($item->publicUrl()) : view('privacy');
    }

    private function display(SiteContent $item)
    {
        if ($item->kind==='pages' && $item->slug==='contact') return app(ContactController::class)->render($item);
        $html=Str::markdown($item->body,['html_input'=>'strip','allow_unsafe_links'=>false,'max_nesting_level'=>25]);
        if ($item->kind!=='posts') return view('site.show',compact('item','html'));
        $posts=SiteContent::live()->where('kind','posts')->where('locale',$item->locale);
        $related=(clone $posts)->whereKeyNot($item->id)
            ->orderByRaw('CASE WHEN post_category = ? THEN 0 ELSE 1 END',[$item->post_category])
            ->latest('published_at')->limit(10)->get();
        $categories=(clone $posts)->whereNotNull('post_category')->select('post_category')->distinct()->orderBy('post_category')->limit(100)->pluck('post_category');
        $feedback=auth()->check()?DB::table('site_post_feedback')->where('content_id',$item->id)->where('user_id',auth()->id())->first():null;
        return response()->view('site.post',compact('item','html','related','categories','feedback'))->header('Cache-Control','private, no-store');
    }
}
