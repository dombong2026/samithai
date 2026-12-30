<?php

namespace Tests\Feature;

use App\Models\SiteContent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PublicContentLayoutTest extends TestCase
{
    use RefreshDatabase;

    private function published(string $kind,string $slug,array $extra=[]): SiteContent
    {
        return SiteContent::create(array_replace([
            'kind'=>$kind,'locale'=>'en','slug'=>$slug,'title'=>ucfirst($slug),
            'summary'=>'Public layout example','body'=>'## Example article',
            'status'=>'published','published_at'=>now(),'revision'=>1,
        ],$extra));
    }

    public function test_shared_public_chrome_does_not_change_workspace(): void
    {
        config([
            'public_site.social_links.github.url'=>'https://github.com/dombong2026/samithai',
            'public_site.social_links.facebook.url'=>null,
            'public_site.social_links.instagram.url'=>'javascript:alert(1)',
        ]);
        $policy=$this->published('policies','test-policy',['category'=>'privacy']);
        $this->published('pages','test-page');
        $this->published('posts','test-post',['post_category'=>'Updates']);
        foreach(['/pages','/posts','/policies','/test-page','/test-post','/policies/'.$policy->id.'/'.$policy->slug] as $path) {
            $response=$this->get($path)->assertOk()
                ->assertSee('assets/ai-public.css')
                ->assertSee('Copyright 2026 | All Rights Reserved.')
                ->assertSee('aria-label="GitHub"',false)
                ->assertSee('href="https://github.com/dombong2026/samithai"',false)
                ->assertDontSee('aria-label="Facebook"',false)
                ->assertDontSee('aria-label="Instagram"',false);
            $html=$response->getContent();
            $this->assertSame(1,preg_match('/<header class="panel-header site-header">(.*?)<\/header>/s',$html,$parts));
            $this->assertStringContainsString('Policy Center</a>',$parts[1]);
            $this->assertStringNotContainsString('>Pages</a>',$parts[1]);
            $this->assertStringContainsString('class="ai-icon-button site-theme"',$parts[1]);
            $this->assertSame(count(config('samith.locales'))+1,substr_count($parts[1],'class="site-locale-flag"'));
            $this->assertStringContainsString('aria-current="true"',$parts[1]);
            $this->assertStringContainsString('class="site-footer-links"',$html);
        }
        $this->get('/test-post')->assertOk()
            ->assertDontSee('class="site-back"',false)
            ->assertSee('class="site-post-main"',false)
            ->assertSee('Related posts');
        $this->get('/km/policies')->assertOk()
            ->assertSee('មជ្ឈមណ្ឌលគោលការណ៍')
            ->assertSee('រក្សាសិទ្ធិ 2026')
            ->assertSee('🇰🇭');
        // Guests now receive the approved showcase and managed public footer.
        $this->get('/en')->assertOk()->assertSee('data-ai-showcase',false)
            ->assertDontSee('assets/ai-public.css')->assertSee('site-footer-inner')
            ->assertSee('Copyright 2026 | All Rights Reserved.')
            ->assertSee('href="https://github.com/dombong2026/samithai"',false);

        // Shared public chrome must not leak into either authenticated workspace state.
        $this->actingAs(User::factory()->create());
        config(['ai_workspace.enabled'=>false]);
        $this->get('/en')->assertOk()->assertSee('data-ai-entry',false)
            ->assertDontSee('assets/ai-public.css')->assertDontSee('site-footer-inner');
        config(['ai_workspace.enabled'=>true]);
        $this->get('/en')->assertOk()->assertSee('data-ai-workspace',false)
            ->assertDontSee('assets/ai-public.css')->assertDontSee('site-footer-inner');
    }

    public function test_configured_social_links_are_visible_and_unconfigured_links_omitted(): void
    {
        config(['public_site.social_links.facebook.url'=>'https://www.facebook.com/example']);
        $this->get('/posts')->assertOk()->assertSee('aria-label="Facebook"',false)
            ->assertSee('href="https://www.facebook.com/example"',false)
            ->assertSee('rel="noopener noreferrer"',false);
    }
}
