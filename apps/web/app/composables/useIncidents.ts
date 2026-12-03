import type { Category, Incident, IncidentDraft, UserAccount } from '~/types/incidents'

interface ApiPayload {
  incidents?: Incident[]
  incident?: Incident
  categories?: Category[]
  users?: UserAccount[]
  error?: string
  details?: string[]
}

export function useIncidents() {
  const { user: activeUser, authFetch } = useAuth()

  const incidents = ref<Incident[]>([])
  const categories = ref<Category[]>([])
  const users = ref<UserAccount[]>([])
  const isLoading = ref(false)
  const isSubmitting = ref(false)
  const loadError = ref('')
  const catalogError = ref('')
  const submitError = ref('')
  const successMessage = ref('')
  const statusFilter = ref('')
  const priorityFilter = ref('')
  const searchQuery = ref('')
  const ownershipFilter = ref<'all' | 'reported' | 'assigned'>('all')
  const technicians = computed(() => users.value.filter(user => user.role === 'technician'))
  const visibleIncidents = computed(() => {
    const query = searchQuery.value.trim().toLocaleLowerCase('es-MX')
    const userId = activeUser.value?.id

    return incidents.value.filter((incident) => {
      const matchesQuery = !query
        || incident.title.toLocaleLowerCase('es-MX').includes(query)
        || incident.location.toLocaleLowerCase('es-MX').includes(query)
      const matchesOwnership = ownershipFilter.value === 'all'
        || (ownershipFilter.value === 'reported' && incident.reported_by === userId)
        || (ownershipFilter.value === 'assigned' && incident.assigned_to === userId)

      return matchesQuery
        && matchesOwnership
        && (!statusFilter.value || incident.status === statusFilter.value)
        && (!priorityFilter.value || incident.priority === priorityFilter.value)
    })
  })

  const incidentDrafts = reactive<Record<string, IncidentDraft>>({})

  function syncIncidentDrafts(list: Incident[]) {
    for (const incident of list) {
      incidentDrafts[incident.id] = {
        status: incident.status,
        priority: incident.priority,
        assignedTo: incident.assigned_to ?? '',
        comment: '',
        saving: false,
        error: '',
        success: '',
      }
    }
  }

  const form = reactive({
    title: '',
    description: '',
    location: '',
    categoryId: '',
  })

  function getErrorMessage(payload: ApiPayload, fallback: string) {
    if (payload.error === 'Referenced category or user does not exist') {
      return 'El ID de categoría o de usuario no existe en la base de datos.'
    }

    if (payload.error === 'Validation failed') {
      return 'Revisa los datos requeridos y vuelve a intentarlo.'
    }

    return payload.error || payload.details?.join(' ') || fallback
  }

  async function readPayload(response: Response): Promise<ApiPayload> {
    try {
      return await response.json() as ApiPayload
    } catch {
      return {}
    }
  }

  async function loadIncidents() {
    isLoading.value = true
    loadError.value = ''

    try {
      const response = await authFetch('/incidents')
      const payload = await readPayload(response)

      if (!response.ok) {
        throw new Error(getErrorMessage(payload, 'No se pudo cargar el listado.'))
      }

      incidents.value = Array.isArray(payload.incidents) ? payload.incidents : []
      syncIncidentDrafts(incidents.value)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      loadError.value = message && !/failed to fetch|networkerror/i.test(message)
        ? message
        : 'No se pudo conectar con la API. Comprueba que Docker Compose esté activo e inténtalo de nuevo.'
    } finally {
      isLoading.value = false
    }
  }

  async function loadCatalogs() {
    catalogError.value = ''

    try {
      const [categoriesRes, usersRes] = await Promise.all([
        authFetch('/categories'),
        canAssignTechnician() ? authFetch('/users') : null,
      ])

      const [categoriesPayload, usersPayload] = await Promise.all([
        readPayload(categoriesRes),
        usersRes ? readPayload(usersRes) : { users: [] },
      ])

      if (!categoriesRes.ok || (usersRes && !usersRes.ok)) {
        throw new Error('No se pudieron cargar las categorías o usuarios.')
      }

      categories.value = Array.isArray(categoriesPayload.categories) ? categoriesPayload.categories : []
      users.value = Array.isArray(usersPayload.users) ? usersPayload.users : []

      if (!form.categoryId && categories.value.length > 0) {
        form.categoryId = categories.value[0]?.id ?? ''
      }
    } catch (error) {
      catalogError.value = error instanceof Error && !/failed to fetch|networkerror/i.test(error.message)
        ? error.message
        : 'No se pudieron cargar las listas de categorías y roles desde la API.'
    }
  }

  async function submitIncident(): Promise<boolean> {
    if (isSubmitting.value) {
      return false
    }

    submitError.value = ''
    successMessage.value = ''

    const reporter = activeUser.value
    if (!reporter) {
      submitError.value = 'Inicia sesión para registrar una incidencia.'
      return false
    }

    const otherCategory = categories.value.find(c => /^otro$/i.test(c.name.trim()))
    const isOtherSelected = form.categoryId === '__other__'
      || (otherCategory !== undefined && form.categoryId === otherCategory.id)

    const selectedCategory = isOtherSelected
      ? (otherCategory ?? categories.value[0])
      : categories.value.find(c => c.id === form.categoryId)

    if (!selectedCategory) {
      submitError.value = 'Selecciona un tipo de incidencia válido.'
      return false
    }

    const trimmedLocation = form.location.trim()
    const trimmedDescription = form.description.trim()
    const resolvedTitle = isOtherSelected
      ? form.title.trim()
      : `${selectedCategory.name} — ${trimmedLocation}`.slice(0, 160)

    if (!resolvedTitle) {
      submitError.value = 'Especifica el título de la incidencia.'
      return false
    }

    isSubmitting.value = true

    try {
      const response = await authFetch('/incidents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: resolvedTitle,
          description: trimmedDescription,
          location: trimmedLocation,
          categoryId: selectedCategory.id,
          reportedBy: reporter.id,
          priority: 'medium',
        }),
      })
      const payload = await readPayload(response)

      if (!response.ok) {
        throw new Error(getErrorMessage(payload, 'No se pudo registrar la incidencia.'))
      }

      if (!payload.incident) {
        throw new Error('La API no devolvió la incidencia creada.')
      }

      incidents.value = [
        payload.incident,
        ...incidents.value.filter(incident => incident.id !== payload.incident?.id),
      ]
      syncIncidentDrafts([payload.incident])
      successMessage.value = 'Tu reporte se registró correctamente.'
      Object.assign(form, {
        title: '',
        description: '',
        location: '',
        categoryId: categories.value[0]?.id ?? '',
      })
      return true
    } catch (error) {
      submitError.value = error instanceof Error
        ? error.message
        : 'Ocurrió un error al registrar la incidencia.'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  function canAssignTechnician() {
    return activeUser.value?.role === 'admin'
  }

  function canChangeStatus(incident: Incident) {
    if (!activeUser.value) {
      return false
    }
    if (activeUser.value.role === 'admin') {
      return true
    }
    if (activeUser.value.role === 'technician') {
      return incident.assigned_to === activeUser.value.id
    }
    return false
  }

  async function updateIncident(incident: Incident): Promise<boolean> {
    const draft = incidentDrafts[incident.id]
    if (!draft || draft.saving || !activeUser.value) {
      return false
    }

    draft.error = ''
    draft.success = ''

    const effectiveAssignee = canAssignTechnician()
      ? (draft.assignedTo || null)
      : (incident.assigned_to ?? null)

    if (draft.status === 'closed' && !effectiveAssignee) {
      draft.error = 'No se puede cerrar una incidencia sin un técnico responsable asignado.'
      return false
    }

    const body: Record<string, string | null> = {
      status: draft.status,
      priority: draft.priority,
    }
    if (canAssignTechnician()) {
      body.assignedTo = draft.assignedTo || null
    }
    if (draft.comment.trim()) {
      body.comment = draft.comment.trim()
    }

    draft.saving = true

    try {
      const response = await authFetch(`/incidents/${encodeURIComponent(incident.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })
      const payload = await readPayload(response)

      if (response.status === 401 || response.status === 403) {
        throw new Error(payload.error || 'Tu sesión no tiene permiso para actualizar esta incidencia.')
      }
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, 'No se pudo actualizar la incidencia.'))
      }

      const updatedIncident = payload.incident
      if (updatedIncident) {
        incidents.value = incidents.value.map(item =>
          item.id === updatedIncident.id ? updatedIncident : item,
        )
        syncIncidentDrafts([updatedIncident])
        const updatedDraft = incidentDrafts[incident.id]
        if (updatedDraft) {
          updatedDraft.success = 'Cambios guardados correctamente.'
        }
      } else {
        await loadIncidents()
      }
      return true
    } catch (error) {
      draft.error = error instanceof Error
        ? error.message
        : 'Ocurrió un error al actualizar la incidencia.'
      return false
    } finally {
      draft.saving = false
    }
  }

  onMounted(() => {
    void Promise.all([loadCatalogs(), loadIncidents()])
  })

  function editIncidentDraft(
    id: string,
    changes: Partial<Pick<IncidentDraft, 'assignedTo' | 'status' | 'priority' | 'comment'>>,
  ) {
    const draft = incidentDrafts[id]
    if (draft) {
      Object.assign(draft, changes)
    }
  }

  function addCategory(category: Category) {
    if (categories.value.some(item => item.id === category.id)) {
      return
    }

    categories.value = [...categories.value, category].sort((first, second) =>
      first.name.localeCompare(second.name, 'es-MX'),
    )
    if (!form.categoryId) {
      form.categoryId = category.id
    }
  }

  function addUser(user: UserAccount) {
    if (users.value.some(item => item.id === user.id)) {
      return
    }
    users.value = [...users.value, user].sort((first, second) =>
      first.name.localeCompare(second.name, 'es-MX'),
    )
  }

  return {
    incidents, categories, activeUser, technicians,
    isLoading, isSubmitting, loadError, catalogError, submitError, successMessage,
    statusFilter, priorityFilter, searchQuery, ownershipFilter, visibleIncidents, incidentDrafts, form,
    loadIncidents, submitIncident, canAssignTechnician, canChangeStatus, updateIncident,
    editIncidentDraft, addCategory, addUser,
  }
}
