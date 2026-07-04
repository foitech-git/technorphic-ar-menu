import { useNavigate } from 'react-router-dom'

function SettingsSchedulePlaceholder() {
  const navigate = useNavigate()

  return (
    <main className="min-h-screen bg-[#f8f9fa] px-4 pt-20 text-[#1c1b1b]">
      <div className="mx-auto max-w-[390px]">
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="mb-6 text-[14px] font-semibold text-[#00694c]"
        >
          ← Back to Settings
        </button>
        <div className="rounded-[18px] bg-white px-5 py-6 shadow-[0_1px_1px_rgba(0,0,0,0.02),0_2px_8px_rgba(0,0,0,0.03)]">
          <h1 className="text-[22px] font-semibold text-[#242424]">Weekly Schedule</h1>
          <p className="mt-2 text-[14px] leading-6 text-[#5E635F]">
            The dedicated weekly schedule editor is ready to replace this placeholder in the next step.
          </p>
        </div>
      </div>
    </main>
  )
}

export default SettingsSchedulePlaceholder
