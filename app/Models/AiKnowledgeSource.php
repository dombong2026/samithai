<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class AiKnowledgeSource extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    protected $guarded = ['*'];
    protected $hidden = ['user_id', 'title', 'body'];
    protected function casts(): array
    {
        return ['title' => 'encrypted', 'body' => 'encrypted', 'revision' => 'integer'];
    }
}
