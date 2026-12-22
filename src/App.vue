<template>
  <header class="app-header">
    <div class="container inner">
      <div class="brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z" /><path d="M9 12l2 2 4-4" />
        </svg>
        AWS Infra Auditor
      </div>
      <nav><RouterLink to="/">Relatórios</RouterLink></nav>
    </div>
  </header>
  <main class="container">
    <RouterView />
  </main>
</template>
