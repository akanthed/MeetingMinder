import { useEffect } from 'react'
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
import { loadDraftValues, saveDraftValues } from './lib/storage'

function AppRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={`${location.pathname}${location.search}`}>
        <Route path="/" element={<Step1Page />} />
        <Route path="/step-1" element={<Navigate to="/" replace />} />
        <Route path="/step-2" element={<Step2Page />} />
        <Route path="/step-3" element={<Step3Page />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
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
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </FormProvider>
  )
}

export default App
