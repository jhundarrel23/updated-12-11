
import {
  Box,
  Typography,
  Card,
  Grid,
  TextField,
  Button,
  Alert,
  CircularProgress
} from '@mui/material';
import useChangePassword from '../../../../hooks-auth/hooks-auth-admin/useChangePassword ';

function SecurityTab() {
  const {
    formData,
    handleChange,
    handleChangePassword,
    error,
    success,
    isLoading
  } = useChangePassword();

  const handleSubmit = (e) => {
    e.preventDefault();
    handleChangePassword();
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box pb={2}>
          <Typography variant="h3">Change Password</Typography>
          <Typography variant="subtitle2">
            Update your account password
          </Typography>
        </Box>
        <Card sx={{ p: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="password"
                  label="Current Password"
                  name="current_password"
                  value={formData.current_password}
                  onChange={handleChange}
                  disabled={isLoading}
                  required
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="password"
                  label="New Password"
                  name="new_password"
                  value={formData.new_password}
                  onChange={handleChange}
                  disabled={isLoading}
                  required
                  helperText="Password must be at least 6 characters"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="password"
                  label="Confirm New Password"
                  name="new_password_confirmation"
                  value={formData.new_password_confirmation}
                  onChange={handleChange}
                  disabled={isLoading}
                  required
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={isLoading}
                  startIcon={isLoading && <CircularProgress size={20} />}
                >
                  {isLoading ? 'Changing Password...' : 'Change Password'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </Card>
      </Grid>
    </Grid>
  );
}

export default SecurityTab;