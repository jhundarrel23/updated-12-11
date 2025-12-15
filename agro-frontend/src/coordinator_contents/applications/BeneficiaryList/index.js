import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import PageHeader from './PageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container } from '@mui/material';
import Footer from 'src/components/Footer';

import RecentBeneficiary from './RecentBeneficiary';
import AllBeneficiariesDialog from './AllBeneficiariesDialog';

function ApplicationsTransactions() {
  const [allBeneficiariesOpen, setAllBeneficiariesOpen] = useState(false);

  return (
    <>
      <Helmet>
        <title>RSBSA Applications</title>
      </Helmet>
      <PageTitleWrapper>
        <PageHeader onViewAll={() => setAllBeneficiariesOpen(true)} />
      </PageTitleWrapper>
      <Container maxWidth="xl">
        <Grid
          container
          direction="row"
          justifyContent="center"
          alignItems="stretch"
          spacing={3}
        >
          <Grid item xs={12}>
            <RecentBeneficiary />
          </Grid>
        </Grid>
      </Container>
      <Footer />
      <AllBeneficiariesDialog
        open={allBeneficiariesOpen}
        onClose={() => setAllBeneficiariesOpen(false)}
      />
    </>
  );
}

export default ApplicationsTransactions;