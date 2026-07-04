import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { CompanyReport } from "@/types";
import { formatDate } from "@/lib/utils";

const GREEN = "#10b981";
const DARK = "#0f172a";
const GRAY = "#475569";
const LIGHT = "#e2e8f0";

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 44,
    fontSize: 10,
    color: DARK,
    fontFamily: "Helvetica",
    lineHeight: 1.5,
  },
  cover: {
    flexDirection: "column",
    justifyContent: "center",
    height: "100%",
  },
  coverBar: {
    width: 60,
    height: 6,
    backgroundColor: GREEN,
    marginBottom: 24,
    borderRadius: 3,
  },
  coverTitle: { fontSize: 34, fontFamily: "Helvetica-Bold", color: DARK },
  coverSub: { fontSize: 14, color: GREEN, marginTop: 8, fontFamily: "Helvetica-Bold" },
  coverMeta: { fontSize: 11, color: GRAY, marginTop: 20 },
  coverBadge: { fontSize: 10, color: GRAY, marginTop: 6 },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: DARK,
    marginBottom: 8,
    marginTop: 18,
    borderBottomWidth: 2,
    borderBottomColor: GREEN,
    paddingBottom: 4,
  },
  paragraph: { fontSize: 10.5, color: GRAY, marginBottom: 6 },
  bullet: { flexDirection: "row", marginBottom: 3 },
  bulletDot: { color: GREEN, marginRight: 6, fontFamily: "Helvetica-Bold" },
  bulletText: { flex: 1, color: GRAY, fontSize: 10 },
  infoRow: { flexDirection: "row", marginBottom: 4 },
  infoLabel: { width: 90, color: DARK, fontFamily: "Helvetica-Bold", fontSize: 10 },
  infoValue: { flex: 1, color: GRAY, fontSize: 10 },
  twoCol: { flexDirection: "row", gap: 20 },
  col: { flex: 1 },
  competitor: {
    marginBottom: 8,
    padding: 8,
    backgroundColor: "#f8fafc",
    borderLeftWidth: 3,
    borderLeftColor: GREEN,
    borderRadius: 3,
  },
  compName: { fontSize: 11, fontFamily: "Helvetica-Bold", color: DARK },
  compSite: { fontSize: 9, color: GREEN, marginBottom: 2 },
  compReason: { fontSize: 9.5, color: GRAY },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 44,
    right: 44,
    borderTopWidth: 1,
    borderTopColor: LIGHT,
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: GRAY,
  },
});

function BulletList({ items }: { items: string[] }) {
  if (!items?.length)
    return <Text style={styles.paragraph}>No information available.</Text>;
  return (
    <View>
      {items.map((item, i) => (
        <View style={styles.bullet} key={i}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function Footer() {
  return (
    <View style={styles.footer} fixed>
      <Text>Generated using AI Company Research Assistant</Text>
      <Text
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

function ReportDocument({ report }: { report: CompanyReport }) {
  return (
    <Document
      title={`${report.companyName} — Research Report`}
      author="AI Company Research Assistant"
    >
      {/* Cover */}
      <Page size="A4" style={styles.page}>
        <View style={styles.cover}>
          <View style={styles.coverBar} />
          <Text style={styles.coverTitle}>{report.companyName || "Company Report"}</Text>
          <Text style={styles.coverSub}>Company Research Report</Text>
          {!!report.website && (
            <Text style={styles.coverMeta}>{report.website}</Text>
          )}
          {!!report.industry && (
            <Text style={styles.coverMeta}>Industry: {report.industry}</Text>
          )}
          <Text style={styles.coverBadge}>Research date: {formatDate(Date.now())}</Text>
        </View>
        <Footer />
      </Page>

      {/* Body */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.sectionTitle}>Executive Summary</Text>
        <Text style={styles.paragraph}>
          {report.summary || "No summary available."}
        </Text>

        <Text style={styles.sectionTitle}>Company Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Name</Text>
          <Text style={styles.infoValue}>{report.companyName || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Website</Text>
          <Text style={styles.infoValue}>{report.website || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Phone</Text>
          <Text style={styles.infoValue}>{report.phone || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoValue}>{report.email || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Address</Text>
          <Text style={styles.infoValue}>{report.address || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Industry</Text>
          <Text style={styles.infoValue}>{report.industry || "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Business Model</Text>
          <Text style={styles.infoValue}>{report.businessModel || "—"}</Text>
        </View>
        {!!report.marketPosition && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Market Position</Text>
            <Text style={styles.infoValue}>{report.marketPosition}</Text>
          </View>
        )}

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Products</Text>
            <BulletList items={report.products} />
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Services</Text>
            <BulletList items={report.services} />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Strengths</Text>
            <BulletList items={report.strengths} />
          </View>
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Weaknesses</Text>
            <BulletList items={report.weaknesses} />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Pain Points</Text>
        <BulletList items={report.painPoints} />

        {!!report.targetCustomers?.length && (
          <>
            <Text style={styles.sectionTitle}>Target Customers</Text>
            <BulletList items={report.targetCustomers} />
          </>
        )}

        {!!report.opportunities?.length && (
          <>
            <Text style={styles.sectionTitle}>Potential Opportunities</Text>
            <BulletList items={report.opportunities} />
          </>
        )}

        <Footer />
      </Page>

      {/* Competitors */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.sectionTitle}>Competitors</Text>
        {report.competitors?.length ? (
          report.competitors.map((c, i) => (
            <View style={styles.competitor} key={i}>
              <Text style={styles.compName}>{c.name}</Text>
              {!!c.website && <Text style={styles.compSite}>{c.website}</Text>}
              <Text style={styles.compReason}>{c.reason}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.paragraph}>No competitors identified.</Text>
        )}

        {!!report.technologyStack?.length && (
          <>
            <Text style={styles.sectionTitle}>Technology Stack</Text>
            <BulletList items={report.technologyStack} />
          </>
        )}

        {!!report.competitiveAdvantages?.length && (
          <>
            <Text style={styles.sectionTitle}>Competitive Advantages</Text>
            <BulletList items={report.competitiveAdvantages} />
          </>
        )}

        <Footer />
      </Page>
    </Document>
  );
}

/** Render the report to a PDF Buffer. */
export async function generateReportPdf(report: CompanyReport): Promise<Buffer> {
  return renderToBuffer(<ReportDocument report={report} />);
}
