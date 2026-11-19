"use client";
import { Box, Container, Link as MuiLink, Typography } from "@mui/material";
import PoweredBy from "./PoweredBy";

export type LegalSection = { heading: string; body: string[] };

// A plain, readable page for the terms and the privacy policy.
export default function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100vh" }}>
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
        <MuiLink href="/" underline="hover" sx={{ fontSize: "13px" }}>← Back to BizBooks</MuiLink>
        <Box sx={{ bgcolor: "white", border: "1px solid #e0e0e0", borderRadius: 2, p: { xs: 2.5, md: 5 }, mt: 2 }}>
          <Typography component="h1" sx={{ fontSize: { xs: "24px", md: "30px" }, fontWeight: 700, mb: 0.5 }}>{title}</Typography>
          <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 2 }}>Last updated {updated}</Typography>
          <Typography sx={{ mb: 3, lineHeight: 1.7 }}>{intro}</Typography>
          {sections.map((s, i) => (
            <Box key={s.heading} sx={{ mb: 3 }}>
              <Typography component="h2" sx={{ fontSize: "18px", fontWeight: 600, mb: 1 }}>{i + 1}. {s.heading}</Typography>
              {s.body.map((p) => (
                <Typography key={p} sx={{ mb: 1, lineHeight: 1.7, fontSize: "15px" }}>{p}</Typography>
              ))}
            </Box>
          ))}
        </Box>
        <PoweredBy legal={false} />
      </Container>
    </Box>
  );
}
