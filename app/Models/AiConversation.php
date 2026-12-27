<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class AiConversation extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $guarded = ['*'];

    protected $hidden = ['user_id', 'messages', 'title'];

    protected function casts(): array
    {
        return [
            'title' => 'encrypted',
            'messages' => 'encrypted:array',
            'revision' => 'integer',
        ];
    }
}
