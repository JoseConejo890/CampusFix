<script setup lang="ts">
const { summary, isSummaryLoading, summaryError, refreshSummary } = useIncidentSummary()

const {
  incidents, categories, activeUser, technicians,
  isLoading, isSubmitting, loadError, catalogError, submitError, successMessage,
  statusFilter, priorityFilter, visibleIncidents, incidentDrafts, form,
  loadIncidents, submitIncident, canAssignTechnician, canChangeStatus, updateIncident,
  editIncidentDraft,
} = useIncidents()
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <main id="inicio" class="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <p v-if="catalogError" class="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
        {{ catalogError }}
      </p>

      <section id="dashboard" class="mb-8 rounded-3xl bg-blue-700 px-6 py-8 text-white shadow-lg shadow-blue-900/10 sm:px-9 sm:py-10">
        <p class="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-blue-100">Servicios universitarios</p>
        <div class="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div class="max-w-2xl">
            <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Reporta una incidencia</h1>
            <p class="mt-3 max-w-xl text-sm leading-6 text-blue-50 sm:text-base">
              Describe el problema y consulta los reportes recientes para ayudar a mantener el campus en buenas condiciones.
            </p>
          </div>
          <IncidentDashboard
            class="w-full md:w-60 md:shrink-0"
            :summary="summary"
            :loading="isSummaryLoading"
            :error="summaryError"
            @refresh="refreshSummary"
          />
        </div>
      </section>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <IncidentReportForm
          id="nuevo-reporte"
          v-model:title="form.title"
          v-model:description="form.description"
          v-model:location="form.location"
          v-model:category-id="form.categoryId"
          v-model:priority="form.priority"
          :categories="categories"
          :active-user="activeUser"
          :is-submitting="isSubmitting"
          :submit-error="submitError"
          :success-message="successMessage"
          @submit="submitIncident"
        />

        <IncidentList
          v-model:status-filter="statusFilter"
          v-model:priority-filter="priorityFilter"
          :total="incidents.length"
          :visible-incidents="visibleIncidents"
          :incident-drafts="incidentDrafts"
          :is-loading="isLoading"
          :load-error="loadError"
          :active-user="activeUser"
          :technicians="technicians"
          :can-assign-technician="canAssignTechnician()"
          :can-change-status="canChangeStatus"
          @refresh="loadIncidents"
          @update="updateIncident"
          @edit="editIncidentDraft"
        />
      </div>
      <section v-if="activeUser?.role === 'admin'" id="administracion" aria-labelledby="admin-title" class="mt-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 id="admin-title" class="text-xl font-bold">Administración</h2>
        <p class="mt-2 text-sm text-slate-600">El panel de administración aún no está disponible.</p>
      </section>
    </main>
  </div>
</template>
