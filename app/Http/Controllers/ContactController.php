<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Models\SiteContent;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class ContactController extends Controller
{
    public function show()
    {
        $locale=app()->getLocale();
        $item=SiteContent::live()->where('kind','pages')->where('slug','contact')
            ->whereIn('locale',array_unique([$locale,'en']))
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END',[$locale])->first();
        return $this->render($item);
    }

    public function render(?SiteContent $item)
    {
        $html=$item ? Str::markdown($item->body,['html_input'=>'strip','allow_unsafe_links'=>false,'max_nesting_level'=>25]) : '';
        return response()->view('site.contact',compact('item','html'))->header('Cache-Control','private, no-store');
    }

    public function store(Request $request)
    {
        $data=$request->validate([
            'contact_name'=>['required','string','max:100'],
            'contact_email'=>['required','string','email','max:190'],
            'contact_subject'=>['required','string','max:160'],
            'contact_message'=>['required','string','min:10','max:4000'],
        ],[],[
            'contact_name'=>__('ui.name'),'contact_email'=>__('ui.email'),
            'contact_subject'=>__('ui.subject'),'contact_message'=>__('ui.message'),
        ]);
        ContactMessage::create([
            'name'=>$data['contact_name'],'email'=>$data['contact_email'],
            'subject'=>$data['contact_subject'],'body'=>$data['contact_message'],'status'=>'new',
        ]);
        return redirect()->route('contact.show')->with('contact_success',__('public_site.contact_received'));
    }

    public function inbox(Request $request)
    {
        $data=$request->validate(['status'=>['nullable','in:new,handled']]);
        $query=ContactMessage::query();
        if (filled($data['status']??null)) $query->where('status',$data['status']);
        $messages=$query->latest()->orderByDesc('id')->paginate(15)->withQueryString();
        return view('dashboard.contact.index',compact('messages'));
    }

    public function message(ContactMessage $message)
    {
        return view('dashboard.contact.show',compact('message'));
    }

    public function status(Request $request, ContactMessage $message)
    {
        $data=$request->validate(['status'=>['required','in:new,handled']]);
        $message->update(['status'=>$data['status']]);
        return redirect()->route('dashboard.contact.show',$message)->with('success',__('public_site.contact_status_saved'));
    }
}
