<script lang="ts">
	import AppWindow from '$lib/components/AppWindow.svelte';
</script>
<svelte:head><title>Notes — ceza.ro</title></svelte:head>
<AppWindow title="Notes" icon="/icons/notes.svg">
	<article class="note">
		<h1>Design is never done</h1>
		<p class="date">May 12, 2026 · 14 min read</p>

		<p>There's a particular kind of exhaustion that comes after you've shipped something. Not the good tiredness from physical effort, but the hollow kind — the kind where you open the thing you made, stare at it, and immediately see every single flaw you couldn't see while you were building it.</p>

		<p>I've shipped dozens of things over the years. Logos, websites, UI kits, motion pieces, brand systems. And every single time, within 48 hours of it being "done," I find myself making a list. Small fixes. Better spacing. That one color that's slightly off. The button label that could be three words shorter. The header font that works but doesn't <em>sing</em>.</p>

		<p>At some point I stopped calling this a problem. It's not perfectionism in the destructive sense — it's just design. Design is a discipline that exists in motion. The moment you freeze it, it starts dying. You can't finish a typeface; you can only abandon it. You can't finish a brand; you can only stop working on it.</p>

		<h2>The myth of completion</h2>

		<p>We invented shipping deadlines because clients need deliverables and teams need closure. But the artifact itself doesn't know it's been shipped. The layout doesn't care that you've invoiced and archived the project. It just keeps existing, in whatever state you left it, flaws included.</p>

		<p>This is why I've started thinking less about "finishing" things and more about "releasing" them. A release is a snapshot. It says: this is what this was, at this moment, given these constraints. It doesn't say: this is perfect. It doesn't say: this won't change. It says: this is what I had to offer right now.</p>

		<p>The distinction matters more than it sounds. Perfectionism comes from treating a release like a final statement. Craft comes from treating it like a log entry.</p>

		<h2>What I keep relearning</h2>

		<p>Every year or so I go back through old projects. Sometimes years old. I'm always surprised by two things in equal measure: how much I cringe at old decisions, and how much I can see that I was genuinely trying. The cringe is useful. The seeing-the-trying is important.</p>

		<p>The cringe means your eye has moved ahead of your hand. That's good. That's growth. The danger is mistaking the cringe for evidence that the work was worthless. It wasn't. It was the exact work that got your eye to where it is now.</p>

		<p>If I hadn't made every terrible logo I made between 2014 and 2018, I wouldn't be able to see why they're terrible. And I wouldn't be able to make better ones. The gap between taste and execution closes slowly, painfully, and only through repetition.</p>

		<h2>On restraint</h2>

		<p>The older I get, the more I find myself reaching for less. Fewer typefaces. Fewer colors. Tighter grids. More white space. This isn't minimalism as aesthetic — it's minimalism as discipline. Every element you add is something you have to justify. Every thing you remove is a decision to trust the remaining elements to carry the weight.</p>

		<p>Restraint is harder than elaboration. Adding things feels like work. Removing things feels like destruction. But most over-designed work is over-designed because the designer didn't trust the simpler version. Didn't believe that a single well-chosen typeface at the right size could be enough. Kept adding until the noise felt like richness.</p>

		<p>Some of the most beautiful things I've seen were almost nothing. A page with a single justified paragraph set in Garamond. A poster that was eighty percent negative space. An icon that was two strokes. The restraint is the thing. The restraint <em>is</em> the design.</p>

		<h2>Tools are not neutral</h2>

		<p>Every tool has an aesthetic. Figma has an aesthetic. Illustrator has an aesthetic. Even CSS has an aesthetic — the things it makes easy tend to appear more often. The default border-radius. The default shadow. The default transition timing.</p>

		<p>When I catch myself making something that looks like "a Figma thing" rather than a considered thing, I know I've been lazy. Not lazy in the bad sense — sometimes you need to move fast and defaults are fine. But lazy in the sense that the tool made a decision and I didn't notice.</p>

		<p>Good design is making the tool disappear. Bad design is when you can see what software made it.</p>

		<h2>The work is the notes</h2>

		<p>I started keeping design notes a couple years ago. Not a portfolio, not a process blog — just notes. Things I noticed. Questions I couldn't answer yet. Observations about work I admired and why. Frustrations with my own limitations.</p>

		<p>The notes are, I think, the most honest record of what I actually believe about design. More honest than the finished work, which is shaped by briefs and clients and deadlines. The notes are just me thinking out loud, with no audience, following threads wherever they go.</p>

		<p>This is one of those notes.</p>

		<p>If you're reading this, hello. I didn't really write it for you. But I hope something in it was useful anyway.</p>
	</article>
</AppWindow>

<style>
	.note {
		max-width: 680px;
		margin: 0 auto;
		padding: 48px 24px 0;
		font-family: 'Lexend', sans-serif;
		color: rgba(255, 255, 255, 0.9);
	}

	.note h1 {
		font-size: 28px;
		font-weight: 600;
		line-height: 1.25;
		margin-bottom: 8px;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.35);
	}

	.note .date {
		font-size: 12px;
		font-weight: 300;
		color: rgba(255, 255, 255, 0.5);
		margin-bottom: 36px;
	}

	.note h2 {
		font-size: 18px;
		font-weight: 500;
		margin-top: 40px;
		margin-bottom: 12px;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
	}

	.note p {
		font-size: 16px;
		font-weight: 300;
		line-height: 1.75;
		margin-bottom: 20px;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
	}

	.note em {
		font-style: italic;
		color: rgba(255, 255, 255, 1);
	}
</style>
