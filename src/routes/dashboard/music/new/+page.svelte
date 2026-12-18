<script lang="ts">
	import { enhance } from '$app/forms';
</script>

<section class="page">
	<h1>New song</h1>
	<p>Create a blank song, then fill in details and upload audio.</p>
	<form method="POST" use:enhance>
		<button type="submit">Create draft</button>
	</form>
</section>

<style>
	.page {
		max-width: 32rem;
		padding: 2rem;
	}
	button {
		padding: 0.6rem 1.2rem;
		font-weight: 600;
	}
</style>
