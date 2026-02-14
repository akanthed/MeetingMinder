import { useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { AnimatePresence } from 'framer-motion'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { Step1Page } from './pages/Step1Page'
import { Step2Page } from './pages/Step2Page'
import { Step3Page } from './pages/Step3Page'
import { ResultsPage } from './pages/ResultsPage'
import { DEFAULT_FORM_VALUES, type MeetingFormValues } from './types'
import { loadDraftValues, loadLastRoute, saveDraftValues } from './lib/storage'

const VALID_STEPS = new Set(['/step-1', '/step-2', '/step-3'])

function getInitialRoute(): string {
  const savedRoute = loadLastRoute()

  return savedRoute && VALID_STEPS.has(savedRoute) ? savedRoute : '/step-1'
}

function AppRoutes() {
  const location = useLocation()
  const initialRoute = useMemo(() => getInitialRoute(), [])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={`${location.pathname}${location.search}`}>
        <Route path="/" element={<Navigate to={initialRoute} replace />} />
        <Route path="/step-1" element={<Step1Page />} />
        <Route path="/step-2" element={<Step2Page />} />
        <Route path="/step-3" element={<Step3Page />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="*" element={<Navigate to="/step-1" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

function App() {
  const methods = useForm<MeetingFormValues>({
    mode: 'onSubmit',
    defaultValues: loadDraftValues() ?? DEFAULT_FORM_VALUES,
  })

  useEffect(() => {
    const subscription = methods.watch((values) => {
      saveDraftValues({
        topic: values.topic ?? DEFAULT_FORM_VALUES.topic,
        goal: values.goal ?? DEFAULT_FORM_VALUES.goal,
        attendees: values.attendees ?? DEFAULT_FORM_VALUES.attendees,
        duration: values.duration ?? DEFAULT_FORM_VALUES.duration,
        asyncOption: values.asyncOption ?? DEFAULT_FORM_VALUES.asyncOption,
        canWait: values.canWait ?? DEFAULT_FORM_VALUES.canWait,
        docsShared: values.docsShared ?? DEFAULT_FORM_VALUES.docsShared,
      })
    })

    return () => subscription.unsubscribe()
  }, [methods])

  return (
    <FormProvider {...methods}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </FormProvider>
  )
}

export default App
