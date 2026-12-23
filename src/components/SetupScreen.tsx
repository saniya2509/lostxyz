import { Settings2, Terminal } from 'lucide-react';
import { Wordmark } from './Wordmark';

export function SetupScreen() {
  return (
    <main className="min-h-[100svh] flex items-center justify-center p-4 sm:p-6 bg-[#F4F6F9]">
      <div className="soft-card w-full max-w-lg p-6 sm:p-8">
        <Wordmark size="lg" />
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#EBF1F6] p-4 text-[#1B2733]">
          <Settings2 className="h-5 w-5 text-[#4A6B8A] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="text-base font-semibold">API connection not configured</h1>
            <p className="mt-1 text-sm text-[#506273] leading-relaxed">
              Campus Lost &amp; Found loads all live records from your deployed Google Apps Script Web App.
              Add <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">VITE_API_URL</code> to connect.
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-4 text-sm text-[#314252] leading-relaxed list-decimal list-inside">
          <li>
            Deploy <code className="font-mono text-xs bg-[#EEF2F6] px-1.5 py-0.5 rounded">Code.gs</code> as a Google
            Apps Script Web App (Execute as: <strong>Me</strong>, Access: <strong>Anyone</strong>).
          </li>
          <li>
            Copy the generated <code className="font-mono text-xs bg-[#EEF2F6] px-1.5 py-0.5 rounded">/exec</code> URL
            and set it in a local <code className="font-mono text-xs bg-[#EEF2F6] px-1.5 py-0.5 rounded">.env</code> file
            or your Vercel Environment Variables.
          </li>
          <li>Restart the dev server or redeploy so Vite picks up the value.</li>
        </ol>

        <div className="mt-5 rounded-2xl bg-[#1B2733] text-[#EBF1F6] p-4 font-mono text-xs overflow-x-auto">
          <div className="flex items-center gap-2 text-[#9DB4C9] mb-2">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.env</span>
          </div>
          <pre className="m-0 whitespace-pre">VITE_API_URL=https://script.google.com/macros/s/YOUR_ID/exec</pre>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 w-full min-h-[48px] rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Reload after configuring
        </button>
      </div>
    </main>
  );
}
