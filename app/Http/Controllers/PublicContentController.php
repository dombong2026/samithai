<?php

namespace App\Http\Controllers;

use App\Models\SiteContent;
use Illuminate\Support\Str;

final class PublicContentController extends Controller
{
    public function index(string $locale, string $kind)
    {
        $items = SiteContent::live()->where('locale',$locale)->where('kind',$kind)->latest('published_at')->paginate(24);
        return view('site.index',compact('kind','items'));
    }

    public function show(string $locale, string $kind, string $slug)
    {
        $item = SiteContent::live()->where(compact('locale','kind','slug'))->firstOrFail();
        return view('site.show', ['item'=>$item,'html'=>$this->render($item->body)]);
    }

    public function privacy()
    {
        $item = SiteContent::live()->where('kind','policies')->where('category','privacy')
            ->where('locale',app()->getLocale())->latest('published_at')->first();
        return $item ? redirect()->route('site.show',[$item->locale,$item->kind,$item->slug]) : view('privacy');
    }

    private function render(string $body): string
    {
        return Str::markdown($body, ['html_input'=>'strip','allow_unsafe_links'=>false,'max_nesting_level'=>25]);
    }
}
