import { useMutation } from '@tanstack/react-query'
import { exportData } from '../lib/useSettings'
import { Button } from './Button'
import { ErrorNote } from './Field'

export function ExportCard() {
  const download = useMutation({ mutationFn: exportData })

  return (
    <section aria-label="Your data" className="space-y-3 rounded-3xl border border-line bg-card p-5">
      <h2 className="text-lg font-medium">Your data</h2>
      <p className="text-sm text-muted">
        Everything in one JSON file: habits, rewards, rules, logs and redeemed rewards, with archived
        and undone ones.
      </p>
      <Button busy={download.isPending} done={download.isSuccess} onClick={() => download.mutate()}>
        Download my data
      </Button>
      {download.isError && <ErrorNote>Couldn't download: {download.error.message}</ErrorNote>}
    </section>
  )
}
