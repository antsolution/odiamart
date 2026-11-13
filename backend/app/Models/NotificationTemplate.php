<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NotificationTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_type',
        'channel',
        'title_en',
        'title_or',
        'body_en',
        'body_or',
        'variables',
        'is_active',
    ];

    protected $casts = [
        'variables' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * Interpolate template variables into message body/title.
     */
    public function render(array $data, string $lang = 'en'): array
    {
        $titleTemplate = ($lang === 'or' && !empty($this->title_or)) ? $this->title_or : $this->title_en;
        $bodyTemplate = ($lang === 'or' && !empty($this->body_or)) ? $this->body_or : $this->body_en;

        foreach ($data as $key => $value) {
            $valStr = is_scalar($value) ? (string) $value : json_encode($value);
            $titleTemplate = str_replace('{{' . $key . '}}', $valStr, $titleTemplate);
            $bodyTemplate = str_replace('{{' . $key . '}}', $valStr, $bodyTemplate);
        }

        return [
            'title' => $titleTemplate,
            'body' => $bodyTemplate,
        ];
    }
}
