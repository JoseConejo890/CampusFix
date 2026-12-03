<script setup lang="ts">
import type { Category } from '~/types/incidents'

const props = defineProps<{
  categories: Category[]
  isSubmitting: boolean
  submitError: string
  successMessage: string
}>()

const emit = defineEmits<{
  submit: []
  viewList: []
}>()

const title = defineModel<string>('title', { required: true })
const description = defineModel<string>('description', { required: true })
const location = defineModel<string>('location', { required: true })
const categoryId = defineModel<string>('categoryId', { required: true })

const regularCategories = computed(() =>
  props.categories.filter(category => !/^otro$/i.test(category.name.trim())),
)
const otherCategory = computed(() =>
  props.categories.find(category => /^otro$/i.test(category.name.trim())) ?? null,
)
const otherValue = computed(() => otherCategory.value?.id ?? '__other__')
const isOtherSelected = computed(() => categoryId.value === otherValue.value)
</script>

<template>
  <section
    class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 sm:p-8"
    aria-labelledby="form-title"
  >
    <div class="mb-6 border-b border-slate-100 pb-5">
      <p class="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Nuevo reporte</p>
      <h2 id="form-title" class="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
        Reportar una incidencia
      </h2>
      <p class="mt-1.5 text-sm text-slate-600">
        Selecciona el tipo de problema e indícanos dónde ocurrió. El equipo técnico asignará la prioridad.
      </p>
    </div>

    <form class="space-y-5" @submit.prevent="emit('submit')">
      <div>
        <label for="category-id" class="mb-1.5 block text-sm font-semibold text-slate-800">
          Tipo de incidencia
        </label>
        <select
          id="category-id"
          v-model="categoryId"
          class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
          name="categoryId"
          required
        >
          <option value="" disabled>Selecciona el tipo de incidencia</option>
          <option v-for="category in regularCategories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
          <option :value="otherValue">Otro (especificar)</option>
        </select>
      </div>

      <div
        v-if="isOtherSelected"
        class="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 transition-all duration-200"
      >
        <label for="incident-title" class="mb-1.5 block text-sm font-semibold text-slate-800">
          Título de la incidencia
        </label>
        <input
          id="incident-title"
          v-model="title"
          class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
          name="title"
          type="text"
          maxlength="160"
          placeholder="Ej. Fuga en bebedero, puerta trabada…"
          required
        >
      </div>

      <div>
        <label for="incident-location" class="mb-1.5 block text-sm font-semibold text-slate-800">
          Ubicación
        </label>
        <input
          id="incident-location"
          v-model="location"
          class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
          name="location"
          type="text"
          maxlength="200"
          placeholder="Edificio, aula, laboratorio o zona del campus"
          required
        >
      </div>

      <div>
        <label for="incident-description" class="mb-1.5 block text-sm font-semibold text-slate-800">
          Descripción
        </label>
        <textarea
          id="incident-description"
          v-model="description"
          class="w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
          name="description"
          rows="4"
          maxlength="3000"
          placeholder="Describe brevemente qué sucede y cualquier referencia útil."
          required
        />
      </div>

      <p v-if="submitError" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
        {{ submitError }}
      </p>

      <div
        v-if="successMessage"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        role="status"
      >
        <span class="font-medium">{{ successMessage }}</span>
        <button
          type="button"
          class="font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
          @click="emit('viewList')"
        >
          Ver incidencias
        </button>
      </div>

      <button
        class="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
        type="submit"
        :disabled="isSubmitting"
      >
        <span
          v-if="isSubmitting"
          class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          aria-hidden="true"
        />
        {{ isSubmitting ? 'Registrando reporte…' : 'Enviar reporte' }}
      </button>
    </form>
  </section>
</template>
