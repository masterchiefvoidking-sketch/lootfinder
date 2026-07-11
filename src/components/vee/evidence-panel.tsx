import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "./verification-badge";
import { ConflictViewer } from "./conflict-viewer";
import { HealthIndicators } from "./health-indicators";
import { VerificationFeedbackForm } from "./verification-feedback-form";
import { VerifyButton } from "./verify-button";
import type { EvidencePanelData } from "@/lib/services/vee";
import { CLAIM_TYPE_LABELS } from "@/lib/vee";
import { formatDate } from "@/lib/utils";
import { Shield, ExternalLink, FileText, Clock, AlertCircle } from "lucide-react";

export function EvidencePanel({ data, opportunityId }: { data: EvidencePanelData; opportunityId: string }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Evidence & Verification
            </CardTitle>
            <div className="flex items-center gap-2">
              <VerificationBadge status={data.badgeStatus} />
              <VerifyButton opportunityId={opportunityId} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-xs text-muted-foreground">{data.disclaimer}</p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Confidence" value={`${data.confidenceScore}%`} />
            <Metric label="Freshness" value={data.dataFreshness} />
            <Metric
              label="Last verified"
              value={data.lastVerifiedAt ? formatDate(data.lastVerifiedAt) : "Never"}
            />
            <Metric label="Method" value={data.verificationMethod} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="font-medium text-xs uppercase text-muted-foreground">Primary source</h4>
              {data.primarySource.url ? (
                <a
                  href={data.primarySource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {data.primarySource.name}
                </a>
              ) : (
                <p>{data.primarySource.name}</p>
              )}
            </div>
            {data.supportingSources.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-xs uppercase text-muted-foreground">Supporting sources</h4>
                {data.supportingSources.map((s) => (
                  <p key={s.name} className="text-muted-foreground">
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                        {s.name}
                      </a>
                    ) : (
                      s.name
                    )}
                  </p>
                ))}
              </div>
            )}
          </div>

          {data.knownLimitations && (
            <div className="flex items-start gap-2 rounded-md border border-yellow-500/20 bg-yellow-500/5 p-3">
              <AlertCircle className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-xs">Known limitations</p>
                <p className="text-muted-foreground text-xs">{data.knownLimitations}</p>
              </div>
            </div>
          )}

          {data.verificationNotes && (
            <p className="text-xs text-muted-foreground border-l-2 border-primary pl-3">{data.verificationNotes}</p>
          )}
        </CardContent>
      </Card>

      <ConflictViewer conflicts={data.conflicts} />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Evidence Records</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.evidence.length === 0 ? (
            <p className="text-sm text-muted-foreground">No evidence records yet.</p>
          ) : (
            data.evidence.map((e, i) => (
              <div key={`${e.field}-${i}`} className="flex flex-wrap items-start justify-between gap-2 py-2 border-b last:border-0">
                <div>
                  <p className="font-medium text-sm">{e.title}</p>
                  <p className="text-muted-foreground">{e.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {e.sourceName}
                    {e.sourceUrl && (
                      <>
                        {" · "}
                        <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          source
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant="outline" className="text-[10px]">
                    {CLAIM_TYPE_LABELS[e.claimType]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{e.confidence}% conf.</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {data.missingInfo.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Missing Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.missingInfo.map((m) => (
              <div key={m.field} className="text-sm">
                <span className="font-medium">{m.label}</span>
                <span className="text-muted-foreground"> — {m.impact}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {data.attachments.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Evidence Attachments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.attachments.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm py-1">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.sourceName}
                    {a.sourceDate && ` · ${formatDate(a.sourceDate)}`}
                  </p>
                </div>
                {a.sourceUrl && (
                  <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">
                    View
                  </a>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {data.timeline.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Evidence Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.timeline.slice(0, 10).map((entry) => (
              <div key={entry.id} className="border-l-2 border-primary/30 pl-3 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">{entry.category}</Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(entry.timestamp)}</span>
                </div>
                <p className="font-medium">{entry.title}</p>
                <p className="text-muted-foreground text-xs">{entry.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <HealthIndicators health={data.health} healthLabel={data.healthLabel} />
      <VerificationFeedbackForm opportunityId={opportunityId} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
