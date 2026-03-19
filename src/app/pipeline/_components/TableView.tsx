import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Github } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { STATE_STYLES } from "../_lib/constants";
import { formatCurrency, formatDate } from "../_lib/format";
import { DEFAULT_LEAD_COLUMNS, LEAD_COLUMNS, LeadColumnKey } from "../_lib/lead-columns";
import {
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTab,
  probabilityNumberToLevel,
} from "../_lib/types";
import { ProjectStageBadge } from "./ProjectStageBadge";
import { SellerBadge } from "./SellerBadge";

interface TableViewProps {
  tab: PipelineTab;
  leads: PipelineLead[];
  projects: PipelineProject[];
  postDelivery: PipelinePostDelivery[];
  visibleLeadColumns?: LeadColumnKey[];
  onOpenLead: (lead: PipelineLead) => void;
  onOpenProject: (project: PipelineProject) => void;
  onOpenPostDelivery: (post: PipelinePostDelivery) => void;
}

const compactHead = "h-auto px-2.5 py-2.5 text-xs leading-tight whitespace-normal break-words";
const compactCell = "px-2.5 py-2.5 align-top text-xs leading-tight whitespace-normal break-words";
const projectHead = "h-auto px-3 py-2.5 text-xs font-medium leading-tight text-muted-foreground/90";
const projectCell = "px-3 py-2.5 align-middle text-sm leading-snug";

const leadColumnWidths: Record<LeadColumnKey, string> = {
  nombre: "w-[190px]",
  estado: "w-[180px]",
  fechas_clave: "w-[170px]",
  vendedor: "w-[190px]",
  contacto: "w-[130px]",
  canales: "w-[230px]",
  ubicacion: "w-[160px]",
  fuente: "w-[145px]",
  ticket_estimado: "w-[135px]",
  ticket_final: "w-[135px]",
  saldo_pendiente: "w-[145px]",
  metodo_pago: "w-[150px]",
};

const tableFrame =
  "rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(11,16,48,0.84)_0%,rgba(8,12,38,0.92)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const themedScrollbar =
  "overflow-x-auto pb-1 [scrollbar-width:thin] [scrollbar-color:#766bc4_#050A2E] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#050A2E] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(90deg,rgba(140,116,205,0.8),rgba(96,119,196,0.78))]";

function rowStatusBadge(status: string) {
  if (status in STATE_STYLES) {
    return (
      <Badge
        variant="outline"
        className={`max-w-full whitespace-normal break-words ${STATE_STYLES[status as keyof typeof STATE_STYLES]}`}
      >
        {status}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="max-w-full whitespace-normal break-words">
      {status}
    </Badge>
  );
}

function probabilityColorClass(level: "Alta" | "Media" | "Baja") {
  if (level === "Alta") {
    return "text-emerald-400";
  }

  if (level === "Media") {
    return "text-orange-400";
  }

  return "text-rose-400";
}

function shouldShowProbability(estado: string) {
  return estado !== "Cerrado Ganado" && estado !== "Cerrado Perdido";
}

function formatProjectLocation(city: string | undefined, country: string | undefined): string {
  const safeCity = (city ?? "").trim();
  const safeCountry = (country ?? "").trim();

  if (safeCity && safeCountry) {
    return `${safeCity}, ${safeCountry}`;
  }

  return safeCity || safeCountry || "-";
}

function toExternalUrl(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function LovableHeartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="table-lovable-heart-gradient" x1="3" y1="5" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A00" />
          <stop offset="52%" stopColor="#FF4D6D" />
          <stop offset="100%" stopColor="#5E8CFF" />
        </linearGradient>
      </defs>
      <path
        d="M12 20.2C11.7 20.2 11.4 20.1 11.2 19.9L5.7 14.8C3.2 12.5 2 10.8 2 8.6C2 5.7 4.2 3.5 7.1 3.5C8.9 3.5 10.5 4.3 11.5 5.7C11.7 5.9 12 5.9 12.2 5.7C13.2 4.3 14.8 3.5 16.6 3.5C19.5 3.5 21.7 5.7 21.7 8.6C21.7 10.8 20.5 12.5 18 14.8L12.5 19.9C12.3 20.1 12.1 20.2 12 20.2Z"
        stroke="url(#table-lovable-heart-gradient)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TableView({
  tab,
  leads,
  projects,
  postDelivery,
  visibleLeadColumns = DEFAULT_LEAD_COLUMNS,
  onOpenLead,
  onOpenProject,
  onOpenPostDelivery,
}: TableViewProps) {
  const visibleColumns = visibleLeadColumns.length > 0 ? visibleLeadColumns : DEFAULT_LEAD_COLUMNS;

  if (tab === "proyectos") {
    return (
      <div className={tableFrame}>
        <div className={themedScrollbar}>
          <Table className="w-full min-w-[1700px] table-auto text-xs">
          <TableHeader>
            <TableRow>
              <TableHead className={`${projectHead} w-[190px]`}>Cliente</TableHead>
              <TableHead className={`${projectHead} w-[290px]`}>Estado produccion</TableHead>
              <TableHead className={`${projectHead} w-[190px] whitespace-nowrap`}>Fecha entrega estimada</TableHead>
              <TableHead className={`${projectHead} w-[290px]`}>Desarrollador asignado</TableHead>
              <TableHead className={`${projectHead} w-[200px]`}>Ubicacion</TableHead>
              <TableHead className={`${projectHead} w-[170px] whitespace-nowrap`}>Fecha inicio</TableHead>
              <TableHead className={`${projectHead} w-[150px]`}>Pago final</TableHead>
              <TableHead className={`${projectHead} w-[210px] whitespace-nowrap`}>Links</TableHead>
              <TableHead className={`${projectHead} w-[280px]`}>Notas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                  No hay proyectos con los filtros actuales.
                </TableCell>
              </TableRow>
            ) : (
              projects.map((project) => {
                const lovableHref = toExternalUrl(project.lovableUrl);
                const githubHref = toExternalUrl(project.githubUrl);

                return (
                  <TableRow
                    key={project.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenProject(project)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onOpenProject(project);
                      }
                    }}
                    className="cursor-pointer border-b border-valhora-light-purple/12 transition-colors hover:bg-[#121a4a]/52"
                  >
                    <TableCell className={`${projectCell} font-medium`}>
                      <p className="max-w-full break-words leading-tight">{project.cliente}</p>
                    </TableCell>
                    <TableCell className={`${projectCell} w-[290px]`}>
                      <ProjectStageBadge
                        state={project.estadoProduccion}
                        layout="stacked"
                        className="w-full max-w-[280px]"
                        textClassName="w-full truncate whitespace-nowrap"
                        iconClassName="max-w-[220px]"
                      />
                    </TableCell>
                    <TableCell className={`${projectCell} whitespace-nowrap`}>{formatDate(project.fechaEntregaEstimada)}</TableCell>
                    <TableCell className={projectCell}>
                      {project.desarrolladorAsignado ? (
                        <SellerBadge
                          name={project.desarrolladorAsignado}
                          className="max-w-[280px] min-w-0"
                          nameClassName="truncate"
                        />
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell className={projectCell}>
                      <p className="max-w-full break-words leading-tight">
                        {formatProjectLocation(project.leadCiudad, project.pais || project.leadPais)}
                      </p>
                    </TableCell>
                    <TableCell className={`${projectCell} whitespace-nowrap`}>{formatDate(project.fechaInicio)}</TableCell>
                    <TableCell className={`${projectCell} text-center`}>
                      <Badge variant={project.pagoFinalRecibido ? "default" : "outline"}>
                        {project.pagoFinalRecibido ? "Si" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell className={`${projectCell} w-[210px] whitespace-nowrap`}>
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant={lovableHref ? "outline" : "ghost"}
                          className="h-7 w-[92px] justify-start gap-1.5 px-2 text-[11px]"
                          disabled={!lovableHref}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (lovableHref) {
                              window.open(lovableHref, "_blank", "noopener,noreferrer");
                            }
                          }}
                        >
                          <LovableHeartIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">Lovable</span>
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant={githubHref ? "outline" : "ghost"}
                          className="h-7 w-[92px] justify-start gap-1.5 px-2 text-[11px]"
                          disabled={!githubHref}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (githubHref) {
                              window.open(githubHref, "_blank", "noopener,noreferrer");
                            }
                          }}
                        >
                          <Github className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">GitHub</span>
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className={projectCell}>
                      <p className="max-w-full break-words leading-tight">{project.leadNotes || "-"}</p>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  if (tab === "post-entrega") {
    return (
      <div className={tableFrame}>
        <div className={themedScrollbar}>
          <Table className="w-full min-w-[1260px] table-fixed text-xs">
          <TableHeader>
            <TableRow>
              <TableHead className={`${compactHead} w-[180px]`}>Cliente</TableHead>
              <TableHead className={`${compactHead} w-[140px]`}>Fecha follow-up</TableHead>
              <TableHead className={`${compactHead} w-[130px]`}>Fecha entrega</TableHead>
              <TableHead className={compactHead}>Resultado</TableHead>
              <TableHead className={`${compactHead} w-[150px]`}>Ofrecio mantenimiento</TableHead>
              <TableHead className={`${compactHead} w-[150px]`}>Acepto mantenimiento</TableHead>
              <TableHead className={`${compactHead} w-[280px]`}>Notas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {postDelivery.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No hay registros post-entrega para mostrar.
                </TableCell>
              </TableRow>
            ) : (
              postDelivery.map((item) => (
                <TableRow
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenPostDelivery(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onOpenPostDelivery(item);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className={`${compactCell} font-medium`}>
                    <p className="max-w-full break-words leading-tight">{item.cliente}</p>
                  </TableCell>
                  <TableCell className={compactCell}>{formatDate(item.fechaFollowUp)}</TableCell>
                  <TableCell className={compactCell}>{formatDate(item.fechaEntrega)}</TableCell>
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">{item.resultado || "-"}</p>
                  </TableCell>
                  <TableCell className={compactCell}>
                    <Badge variant={item.ofrecioMantenimiento ? "default" : "outline"}>
                      {item.ofrecioMantenimiento ? "Si" : "No"}
                    </Badge>
                  </TableCell>
                  <TableCell className={compactCell}>
                    <Badge variant={item.aceptoMantenimiento ? "default" : "outline"}>
                      {item.aceptoMantenimiento ? "Si" : "No"}
                    </Badge>
                  </TableCell>
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">{item.leadNotes || "-"}</p>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className={tableFrame}>
      <div className={themedScrollbar}>
        <Table className="w-full min-w-[2060px] table-fixed text-xs">
        <TableHeader>
          <TableRow>
            {LEAD_COLUMNS
              .filter((column) => visibleColumns.includes(column.key))
              .map((column) => (
                <TableHead key={column.key} className={`${compactHead} ${leadColumnWidths[column.key]}`}>
                  {column.label}
                </TableHead>
              ))}
            <TableHead className={`${compactHead} w-[280px]`}>Notas</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.length === 0 ? (
            <TableRow>
              <TableCell colSpan={visibleColumns.length + 1} className="py-8 text-center text-muted-foreground">
                Sin resultados. Ajusta filtros o crea un nuevo lead.
              </TableCell>
            </TableRow>
          ) : (
            leads.map((lead) => {
              const probabilityLevel = probabilityNumberToLevel(lead.probabilidad);
              return (
              <TableRow
                key={lead.id}
                className="cursor-pointer"
                onClick={() => onOpenLead(lead)}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpenLead(lead);
                  }
                }}
              >
                {visibleColumns.includes("nombre") ? (
                  <TableCell className={`${compactCell} font-medium`}>
                    <span className="break-words">{lead.nombreNegocio}</span>
                    {shouldShowProbability(lead.estado) && probabilityLevel ? (
                      <>
                        {" "}
                        <span className={probabilityColorClass(probabilityLevel)}>
                          ({probabilityLevel})
                        </span>
                      </>
                    ) : null}
                  </TableCell>
                ) : null}
                {visibleColumns.includes("estado") ? (
                  <TableCell className={compactCell}>
                    {rowStatusBadge(lead.estado)}
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDate(lead.ultimoContacto)}</p>
                  </TableCell>
                ) : null}
                {visibleColumns.includes("fechas_clave") ? (
                  <TableCell className={compactCell}>
                    {lead.proximaAccion ? (
                      <p className="font-medium">{lead.proximaAccion}</p>
                    ) : (
                      <p>-</p>
                    )}
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDate(lead.fechasClave)}</p>
                  </TableCell>
                ) : null}
                {visibleColumns.includes("vendedor") ? (
                  <TableCell className={compactCell}>
                    {lead.vendedor ? <SellerBadge name={lead.vendedor} /> : "-"}
                  </TableCell>
                ) : null}
                {visibleColumns.includes("contacto") ? (
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">{lead.contacto || "-"}</p>
                  </TableCell>
                ) : null}
                {visibleColumns.includes("canales") ? (
                  <TableCell className={compactCell}>
                    {lead.telefono || lead.email || lead.instagram ? (
                      <div className="space-y-0.5">
                        {lead.telefono ? (
                          <p>
                            <span className="text-muted-foreground">Tel:</span> {lead.telefono}
                          </p>
                        ) : null}
                        {lead.email ? (
                          <p className="break-all">
                            <span className="text-muted-foreground">Email:</span> {lead.email}
                          </p>
                        ) : null}
                        {lead.instagram ? (
                          <p className="break-all">
                            <span className="text-muted-foreground">IG:</span> {lead.instagram}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                ) : null}
                {visibleColumns.includes("ubicacion") ? (
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">
                      {lead.ciudad && lead.pais ? `${lead.ciudad}, ${lead.pais}` : lead.ciudad || lead.pais || "-"}
                    </p>
                  </TableCell>
                ) : null}
                {visibleColumns.includes("fuente") ? (
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">{lead.fuenteLead || "-"}</p>
                  </TableCell>
                ) : null}
                {visibleColumns.includes("ticket_estimado") ? (
                  <TableCell className={compactCell}>{formatCurrency(lead.ticketEstimado)}</TableCell>
                ) : null}
                {visibleColumns.includes("ticket_final") ? (
                  <TableCell className={compactCell}>{formatCurrency(lead.ticketFinal)}</TableCell>
                ) : null}
                {visibleColumns.includes("saldo_pendiente") ? (
                  <TableCell className={`${compactCell} ${lead.saldoPendiente && lead.saldoPendiente > 0 ? "text-destructive" : ""}`}>
                    {formatCurrency(lead.saldoPendiente)}
                  </TableCell>
                ) : null}
                {visibleColumns.includes("metodo_pago") ? (
                  <TableCell className={compactCell}>
                    <p className="max-w-full break-words leading-tight">{lead.metodoPago || "-"}</p>
                  </TableCell>
                ) : null}
                <TableCell className={compactCell}>
                  <p className="max-w-full break-words leading-tight">{lead.notes || "-"}</p>
                </TableCell>
              </TableRow>
              );
            })
          )}
        </TableBody>
        </Table>
      </div>
    </div>
  );
}
