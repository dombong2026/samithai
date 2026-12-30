<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class SiteContent extends Model
{
    public const KINDS = ['policies', 'pages', 'posts'];
    public const CATEGORIES = ['privacy', 'terms', 'cookies', 'acceptable_use', 'data_rights', 'ai_disclosure', 'retention', 'other'];
    protected $fillable = ['kind','locale','slug','title','body','summary','category','jurisdiction','effective_date','status','revision','published_at'];

    protected function casts(): array
    {
        return ['effective_date'=>'date','published_at'=>'datetime','revision'=>'integer'];
    }

    public function scopeLive($query)
    {
        return $query->where('status','published')->where('published_at','<=',now());
    }
}
