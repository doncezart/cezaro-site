<script lang="ts">
  let {
    label,
    value
  }: {
    label: string;
    value: number;
  } = $props();
</script>

<div class="card">
  <span class="value">{value}</span>
  <span class="label">{label}</span>
</div>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: rgba(0, 0, 0, 0.04);
    border: 1px solid rgba(0, 0, 0, 0.07);
    border-radius: 10px;
    padding: 16px 20px;
    min-width: 120px;
  }

  .value {
    font-family: 'Lexend', sans-serif;
    font-size: 28px;
    font-weight: 500;
    color: #1a1a1a;
    line-height: 1;
  }

  .label {
    font-family: 'Lexend', sans-serif;
    font-size: 12px;
    font-weight: 300;
    color: rgba(0, 0, 0, 0.5);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
</style>
