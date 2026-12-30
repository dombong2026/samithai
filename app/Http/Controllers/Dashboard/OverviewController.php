<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\{User,AiConversation,SiteContent,SupportTicket,ContactMessage};

final class OverviewController extends Controller
{
    public function index()
    {
        return view('dashboard.overview',['stats'=>$this->snapshot()]);
    }

    public function data()
    {
        return response()->json($this->snapshot())->header('Cache-Control','private, no-store');
    }

    private function snapshot(): array
    {
        $accounts=User::count();
        $admins=User::where('role','admin')->count();
        $statuses=SiteContent::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total','status');
        $days=[];
        for ($i=6;$i>=0;$i--) {
            $day=now()->subDays($i)->startOfDay();
            $days[]=['date'=>$day->toDateString(),'count'=>User::where('created_at','>=',$day)->where('created_at','<',$day->copy()->addDay())->count()];
        }
        return [
            'metrics'=>[
                'total_users'=>$accounts,'administrators'=>$admins,'members'=>max(0,$accounts-$admins),
                'conversations'=>AiConversation::count(),'posts'=>SiteContent::live()->where('kind','posts')->count(),
                'pages'=>SiteContent::live()->where('kind','pages')->count(),'policies'=>SiteContent::where('kind','policies')->where('status','draft')->count(),
                'open_tickets'=>SupportTicket::where('status','open')->count(),'new_contacts'=>ContactMessage::where('status','new')->count(),
            ],
            'roles'=>['administrators'=>$admins,'members'=>max(0,$accounts-$admins)],
            'content'=>['published'=>(int)($statuses['published']??0),'draft'=>(int)($statuses['draft']??0),'archived'=>(int)($statuses['archived']??0)],
            'days'=>$days,'updated'=>now()->toIso8601String(),
        ];
    }
}
