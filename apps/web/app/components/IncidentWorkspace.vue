<script setup lang="ts">
import type { Incident } from '~/types/incidents'

type WorkspaceTab = 'incidents' | 'report' | 'admin'

const activeTab = defineModel<WorkspaceTab>('activeTab', { required: true })

const { summary, isSummaryLoading, summaryError, refreshSummary } = useIncidentSummary()

const {
  incidents, categories, activeUser, technicians,
  isLoading, isSubmitting, loadError, catalogError, submitError, successMessage,
  statusFilter, priorityFilter, searchQuery, ownershipFilter, visibleIncidents, incidentDrafts, form,
  loadIncidents, submitIncident, canAssignTechnician, canChangeStatus, updateIncident,
  editIncidentDraft, addCategory, addUser,
} = useIncidents()

async function handleSubmitIncident() {
  const ok = await submitIncident()
  if (ok) {
    void refreshSummary()
  }
}

async function handleUpdateIncident(incident: Incident) {
  const ok = await updateIncident(incident)
  if (ok) {
    void refreshSummary()
  }
}

async function handleRefreshAll() {
  await Promise.all([loadIncidents(), refreshSummary()])
}
</script>

<template>
  <main class="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
    <p
      v-if="catalogError"
      class="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      role="alert"
    >
      {{ catalogError }}
    </p>

    <section v-if="activeTab === 'incidents'" class="space-y-6">
      <div class="rounded-3xl bg-gradient-to-br from-blue-700 to-blue-800 px-6 py-6 text-white shadow-md shadow-blue-900/10 sm:px-8">
        <div class="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">Panel de incidencias</p>
            <h1 class="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">Seguimiento en el campus</h1>
            <p class="mt-1.5 max-w-xl text-sm text-blue-100">
              Consulta el estado de los reportes y gestiona las incidencias asignadas.
            </p>
            <button
              type="button"
              class="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-blue-800 shadow-sm transition-all duration-200 hover:bg-blue-50"
              @click="activeTab = 'report'"
            >
              <span>+ Nuevo reporte</span>
            </button>
          </div>
          <IncidentDashboard
            class="w-full md:w-64 md:shrink-0"
            :summary="summary"
            :loading="isSummaryLoading"
            :error="summaryError"
            @refresh="refreshSummary"
          />
        </div>
      </div>

      <IncidentList
        v-model:status-filter="statusFilter"
        v-model:priority-filter="priorityFilter"
        v-model:search-query="searchQuery"
        v-model:ownership-filter="ownershipFilter"
        :total="incidents.length"
        :visible-incidents="visibleIncidents"
        :incident-drafts="incidentDrafts"
        :is-loading="isLoading"
        :load-error="loadError"
        :active-user="activeUser"
        :technicians="technicians"
        :can-assign-technician="canAssignTechnician()"
        :can-change-status="canChangeStatus"
        @refresh="handleRefreshAll"
        @update="handleUpdateIncident"
        @edit="editIncidentDraft"
      />
    </section>

    <section v-else-if="activeTab === 'report'" class="mx-auto max-w-2xl">
      <IncidentReportForm
        v-model:title="form.title"
        v-model:description="form.description"
        v-model:location="form.location"
        v-model:category-id="form.categoryId"
        :categories="categories"
        :is-submitting="isSubmitting"
        :submit-error="submitError"
        :success-message="successMessage"
        @submit="handleSubmitIncident"
        @view-list="activeTab = 'incidents'"
      />
    </section>

    <section v-else-if="activeTab === 'admin' && activeUser?.role === 'admin'">
      <AdminPanel
        :categories="categories"
        @category-created="addCategory"
        @user-created="addUser"
      />
    </section>
  </main>
</template>
