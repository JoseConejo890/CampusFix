<script setup lang="ts">
import type { Category, UserAccount } from '~/types/incidents'
import { roleLabels } from '~/utils/incidentLabels'

interface AdminPayload {
  user?: UserAccount
  category?: Category
  error?: string
}

const props = defineProps<{
  categories: Category[]
}>()

const emit = defineEmits<{
  categoryCreated: [category: Category]
  userCreated: [user: UserAccount]
}>()

const { authFetch } = useAuth()
const userForm = reactive({
  name: '',
  email: '',
  role: 'student',
  password: '',
})
const categoryForm = reactive({
  name: '',
  description: '',
})
const creatingUser = ref(false)
const creatingCategory = ref(false)
const userError = ref('')
const categoryError = ref('')
const userSuccess = ref('')
const categorySuccess = ref('')
const createdCredentials = ref<{ name: string, email: string, role: string, password: string } | null>(null)

async function readPayload(response: Response): Promise<AdminPayload> {
  try {
    return await response.json() as AdminPayload
  } catch {
    return {}
  }
}

function errorMessage(payload: AdminPayload, fallback: string) {
  return payload.error || fallback
}

async function createUser() {
  if (creatingUser.value) return

  creatingUser.value = true
  userError.value = ''
  userSuccess.value = ''
  createdCredentials.value = null

  const password = userForm.password
  try {
    const response = await authFetch('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        password,
      }),
    })
    const payload = await readPayload(response)
    if (!response.ok || !payload.user) {
      throw new Error(errorMessage(payload, 'No se pudo crear la cuenta.'))
    }

    createdCredentials.value = {
      name: payload.user.name,
      email: payload.user.email,
      role: payload.user.role,
      password,
    }
    emit('userCreated', payload.user)
    userSuccess.value = 'La cuenta fue creada correctamente.'
    Object.assign(userForm, { name: '', email: '', role: 'student', password: '' })
  } catch (error) {
    userError.value = error instanceof Error ? error.message : 'No se pudo crear la cuenta.'
  } finally {
    creatingUser.value = false
  }
}

async function createCategory() {
  if (creatingCategory.value) return

  creatingCategory.value = true
  categoryError.value = ''
  categorySuccess.value = ''
  try {
    const response = await authFetch('/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim(),
      }),
    })
    const payload = await readPayload(response)
    if (!response.ok || !payload.category) {
      throw new Error(errorMessage(payload, 'No se pudo crear la categoría.'))
    }

    emit('categoryCreated', payload.category)
    categorySuccess.value = `La categoría “${payload.category.name}” ya está disponible para los reportes.`
    Object.assign(categoryForm, { name: '', description: '' })
  } catch (error) {
    categoryError.value = error instanceof Error ? error.message : 'No se pudo crear la categoría.'
  } finally {
    creatingCategory.value = false
  }
}
</script>

<template>
  <section aria-labelledby="admin-title" class="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 sm:p-7">
    <div class="mb-6">
      <p class="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Administración</p>
      <h2 id="admin-title" class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Usuarios y categorías</h2>
      <p class="mt-2 text-sm leading-6 text-slate-600">Crea cuentas de estudiantes o técnicos y mantén actualizado el catálogo de categorías.</p>
    </div>

    <div class="grid gap-6 xl:grid-cols-2">
      <form class="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all duration-200 sm:p-5" @submit.prevent="createUser">
        <h3 class="text-base font-bold text-slate-900">Crear cuenta</h3>
        <p class="mt-1 text-sm text-slate-600">La contraseña inicial se mostrará una sola vez al terminar.</p>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <label class="text-sm font-semibold text-slate-700 sm:col-span-2">
            Nombre completo
            <input v-model="userForm.name" required maxlength="120" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
          </label>
          <label class="text-sm font-semibold text-slate-700 sm:col-span-2">
            Correo electrónico
            <input v-model="userForm.email" required type="email" maxlength="160" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
          </label>
          <label class="text-sm font-semibold text-slate-700">
            Rol
            <select v-model="userForm.role" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              <option value="student">Estudiante</option>
              <option value="technician">Técnico</option>
            </select>
          </label>
          <label class="text-sm font-semibold text-slate-700">
            Contraseña inicial
            <input v-model="userForm.password" required type="password" minlength="6" autocomplete="new-password" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
          </label>
        </div>
        <p v-if="userError" class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800" role="alert">{{ userError }}</p>
        <p v-if="userSuccess" class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" role="status">{{ userSuccess }}</p>
        <button type="submit" :disabled="creatingUser" class="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60">
          <span v-if="creatingUser" class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          {{ creatingUser ? 'Creando usuario…' : 'Crear usuario' }}
        </button>

        <div v-if="createdCredentials" class="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm text-slate-800" role="status">
          <p class="font-bold text-blue-950">Credenciales para entregar</p>
          <dl class="mt-2 grid gap-1.5 sm:grid-cols-[7rem_1fr]">
            <dt class="font-semibold text-slate-600">Nombre</dt><dd>{{ createdCredentials.name }}</dd>
            <dt class="font-semibold text-slate-600">Correo</dt><dd>{{ createdCredentials.email }}</dd>
            <dt class="font-semibold text-slate-600">Rol</dt><dd>{{ roleLabels[createdCredentials.role] || createdCredentials.role }}</dd>
            <dt class="font-semibold text-slate-600">Contraseña</dt><dd class="font-mono font-semibold">{{ createdCredentials.password }}</dd>
          </dl>
          <p class="mt-3 text-xs leading-5 text-slate-600">Comparte esta información de forma segura e indica a la persona que cambie su contraseña al iniciar sesión.</p>
        </div>
      </form>

      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all duration-200 sm:p-5">
        <form @submit.prevent="createCategory">
          <h3 class="text-base font-bold text-slate-900">Agregar categoría</h3>
          <div class="mt-4 grid gap-3">
            <label class="text-sm font-semibold text-slate-700">
              Nombre
              <input v-model="categoryForm.name" required maxlength="120" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
            </label>
            <label class="text-sm font-semibold text-slate-700">
              Descripción <span class="font-normal text-slate-500">(opcional)</span>
              <textarea v-model="categoryForm.description" maxlength="500" rows="2" class="mt-1.5 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition-all duration-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            </label>
          </div>
          <p v-if="categoryError" class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800" role="alert">{{ categoryError }}</p>
          <p v-if="categorySuccess" class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" role="status">{{ categorySuccess }}</p>
          <button type="submit" :disabled="creatingCategory" class="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-700 bg-white px-4 py-2.5 text-sm font-bold text-blue-800 transition-all duration-200 hover:bg-blue-50 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60">
            {{ creatingCategory ? 'Creando categoría…' : 'Crear categoría' }}
          </button>
        </form>

        <div class="mt-6 border-t border-slate-200 pt-4">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-base font-bold text-slate-900">Categorías disponibles</h3>
            <span class="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">{{ props.categories.length }}</span>
          </div>
          <ul class="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
            <li v-for="category in props.categories" :key="category.id" class="rounded-xl bg-white px-3 py-2 text-sm text-slate-700">
              <p class="font-semibold text-slate-900">{{ category.name }}</p>
              <p v-if="category.description" class="mt-0.5 text-xs text-slate-500">{{ category.description }}</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
