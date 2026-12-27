import { CorrectionRequestForm } from "@/components/CorrectionRequestForm";

export default function CorrectionsPage() {
  return (
    <div className="route-shell space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Correction Requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use this form to submit a correction or right-to-respond request. We acknowledge within 48 hours and target review within 14 days.
        </p>
      </div>
      <CorrectionRequestForm targetType="case" targetId={1} />
    </div>
  );
}
