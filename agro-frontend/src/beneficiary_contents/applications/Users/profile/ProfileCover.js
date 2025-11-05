import PropTypes from 'prop-types';
import {
  Box,
  Typography,
  Card,
  Avatar,
  Button,
  IconButton,
  styled
} from '@mui/material';

import ArrowBackTwoToneIcon from '@mui/icons-material/ArrowBackTwoTone';
import UploadTwoToneIcon from '@mui/icons-material/UploadTwoTone';
import VerifiedIcon from '@mui/icons-material/Verified';
import { Sprout, Leaf, TreePine } from 'lucide-react';

const Input = styled('input')({
  display: 'none'
});

const AvatarWrapper = styled(Card)(
  ({ theme }) => `
    position: relative;
    overflow: visible;
    display: inline-block;
    margin-top: -${theme.spacing(9)};
    margin-left: ${theme.spacing(2)};

    .MuiAvatar-root {
      width: ${theme.spacing(16)};
      height: ${theme.spacing(16)};
      background-color: #f5f5f5;
      border: 4px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
`
);

const ButtonUploadWrapper = styled(Box)(
  ({ theme }) => `
    position: absolute;
    width: ${theme.spacing(4)};
    height: ${theme.spacing(4)};
    bottom: -${theme.spacing(1)};
    right: -${theme.spacing(1)};

    .MuiIconButton-root {
      border-radius: 100%;
      background: ${theme.colors.primary.main};
      color: ${theme.palette.primary.contrastText};
      box-shadow: ${theme.colors.shadows.primary};
      width: ${theme.spacing(4)};
      height: ${theme.spacing(4)};
      padding: 0;
  
      &:hover {
        background: ${theme.colors.primary.dark};
      }
    }
`
);

const CardCover = styled(Card)(
  ({ theme }) => `
    position: relative;
    background: linear-gradient(135deg, #2e7d32 0%, #4caf50 25%, #81c784 50%, #1976d2 75%, #42a5f5 100%);
    height: ${theme.spacing(26)};
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: ${theme.spacing(2)};
`
);

const IconPattern = styled(Box)`
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  opacity: 0.3;
  z-index: 1;
  overflow: hidden;
`;

const CardCoverAction = styled(Box)(
  ({ theme }) => `
    position: absolute;
    right: ${theme.spacing(2)};
    bottom: ${theme.spacing(2)};
    z-index: 2;
`
);

const ProfileCover = ({ user }) => {
  return (
    <Box sx={{ mb: 4, position: 'relative' }}>
      <Box display="flex" mb={3}>
        <IconButton color="primary" sx={{ p: 2, mr: 2 }}>
          <ArrowBackTwoToneIcon />
        </IconButton>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
            <Sprout size={32} />
          </Avatar>
          <Box>
            <Typography variant="h3" component="h3" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              RSBSA Beneficiary Profile
              {user.followers === 'Verified' && (
                <VerifiedIcon color="success" sx={{ fontSize: 28 }} />
              )}
            </Typography>
            <Typography variant="subtitle2">
              Registry System for Basic Sectors in Agriculture
            </Typography>
          </Box>
        </Box>
      </Box>
      <CardCover>
        <IconPattern>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, p: 2 }}>
            {[...Array(20)].map((_, i) => (
              <Box key={i} sx={{ color: 'white' }}>
                {i % 3 === 0 ? <Sprout size={40} /> : i % 3 === 1 ? <Leaf size={40} /> : <TreePine size={40} />}
              </Box>
            ))}
          </Box>
        </IconPattern>
        <CardCoverAction>
          <Input accept="image/*" id="change-cover" multiple type="file" />
          <label htmlFor="change-cover">
            <Button
              startIcon={<UploadTwoToneIcon />}
              variant="contained"
              component="span"
              sx={{
                bgcolor: 'rgba(255,255,255,0.95)',
                color: 'primary.main',
                fontWeight: 'bold',
                '&:hover': {
                  bgcolor: 'white',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              Change cover
            </Button>
          </label>
        </CardCoverAction>
      </CardCover>
      <AvatarWrapper>
        <Avatar variant="rounded" alt={user.name} src={user.avatar} />
        <ButtonUploadWrapper>
          <Input
            accept="image/*"
            id="icon-button-file"
            name="icon-button-file"
            type="file"
          />
          <label htmlFor="icon-button-file">
            <IconButton component="span" color="primary">
              <UploadTwoToneIcon />
            </IconButton>
          </label>
        </ButtonUploadWrapper>
      </AvatarWrapper>
      <Box py={2} pl={2} mb={3}>
        <Typography gutterBottom variant="h4">
          {user.name}
        </Typography>
        <Typography variant="subtitle2">{user.description}</Typography>
        <Typography sx={{ py: 2 }} variant="subtitle2" color="text.primary">
          {user.jobtitle} | {user.location} | Status: {user.followers}
        </Typography>
      </Box>
    </Box>
  );
};

ProfileCover.propTypes = {
  // @ts-ignore
  user: PropTypes.object.isRequired
};

export default ProfileCover;