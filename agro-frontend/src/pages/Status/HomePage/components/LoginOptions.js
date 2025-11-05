/* eslint-disable no-unused-vars */
import React from 'react';
import { Box, Typography, Button, Container, Card, CardContent } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { User, ArrowRight, Wheat, Shield, Bell, CheckCircle } from 'lucide-react';

const BeneficiaryPortal = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Wheat size={28} />,
      title: "Agricultural Benefits",
      description: "Access farming subsidies and support programs"
    },
    {
      icon: <Shield size={28} />,
      title: "Secure Platform",
      description: "Bank-level security for your data"
    },  
    {
      icon: <Bell size={28} />,
      title: "Instant Notifications",
      description: "Stay updated on program changes"
    }
  ];

  const benefits = [
    "Government verified platform",
    "Real-time benefit tracking",
    "24/7 accessible dashboard",
    "Free and easy to use"
  ];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: '#f8fafb',
        position: 'relative'
      }}
    >
     
     

      <Container maxWidth="lg">
        <Box sx={{ py: { xs: 6, md: 10 } }}>
          
          {/* Hero Section */}
          <Box sx={{ textAlign: 'center', mb: 8 }}>
            
            {/* Badge */}
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 3,
                py: 1,
                mb: 4,
                borderRadius: '50px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46'
              }}
            >
              <Typography variant="body2" fontWeight={600}>
                Para sa mga Magsasakang Pilipino
              </Typography>
            </Box>

            {/* Title */}
            <Typography
              variant="h1"
              sx={{
                fontWeight: 800,
                color: '#111827',
                mb: 3,
                fontSize: { xs: '2.5rem', md: '3.75rem' },
                lineHeight: 1.1,
                letterSpacing: '-0.02em'
              }}
            >
              Farmers Portal
            </Typography>

            {/* Subtitle */}
            <Typography
              variant="h5"
              sx={{
                mb: 5,
                maxWidth: '650px',
                mx: 'auto',
                lineHeight: 1.6,
                fontWeight: 400,
                fontSize: { xs: '1.125rem', md: '1.25rem' },
                color: '#6b7280'
              }}
            >
              Track your agricultural benefits and subsidies in one secure platform
            </Typography>

            {/* CTA Button */}
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowRight size={20} />}
              onClick={() => navigate('/beneficiary-register')}
              sx={{
                py: 2,
                px: 5,
                fontSize: '1.125rem',
                fontWeight: 600,
                borderRadius: '12px',
                textTransform: 'none',
                background: '#10b981',
                boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)',
                transition: 'all 0.2s ease',
                '&:hover': {
                  background: '#059669',
                  boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.4)',
                  transform: 'translateY(-1px)',
                },
                '&:active': {
                  transform: 'translateY(0)',
                }
              }}
            >
              Get Started
            </Button>

            {/* Trust Indicators */}
            <Box sx={{ mt: 5, display: 'flex', justifyContent: 'center', gap: 4, flexWrap: 'wrap' }}>
              {benefits.map((benefit, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircle size={18} color="#10b981" />
                  <Typography variant="body2" color="#6b7280" fontWeight={500}>
                    {benefit}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Feature Cards */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 3,
              maxWidth: '1000px',
              mx: 'auto'
            }}
          >
            {features.map((feature, index) => (
              <Card
                key={index}
                sx={{
                  borderRadius: '16px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    transform: 'translateY(-4px)',
                    borderColor: '#d1d5db',
                  }
                }}
              >
                <CardContent sx={{ p: 4 }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: '12px',
                      background: '#ecfdf5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 3,
                      color: '#10b981'
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" fontWeight={600} color="#111827" mb={1.5}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="#6b7280" lineHeight={1.6}>
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* Bottom Section */}
          <Box
            sx={{
              mt: 10,
              p: 5,
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              textAlign: 'center',
              color: 'white'
            }}
          >
            <Typography variant="h4" fontWeight={700} mb={2}>
              Ready to get started?
            </Typography>
            <Typography variant="body1" mb={4} sx={{ opacity: 0.9, maxWidth: '600px', mx: 'auto' }}>
              Join thousands of Filipino farmers already benefiting from our platform
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/beneficiary-register')}
              sx={{
                py: 2,
                px: 5,
                fontSize: '1.125rem',
                fontWeight: 600,
                borderRadius: '12px',
                textTransform: 'none',
                background: 'white',
                color: '#10b981',
                '&:hover': {
                  background: '#f9fafb',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }
              }}
            >
              Create Your Account
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default BeneficiaryPortal;