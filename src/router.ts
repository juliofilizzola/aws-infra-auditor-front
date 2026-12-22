import { createRouter, createWebHistory } from 'vue-router'
import DiffView from '@/views/DiffView.vue'
import ReportDetailView from '@/views/ReportDetailView.vue'
import ReportsView from '@/views/ReportsView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'reports', component: ReportsView },
    { path: '/reports/:id', name: 'report', component: ReportDetailView },
    { path: '/diff', name: 'diff', component: DiffView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
