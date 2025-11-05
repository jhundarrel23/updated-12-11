import React from 'react';
import { Users } from 'lucide-react';

const StaffSection = () => {
  const municipalAgriculturist = {
    name: 'Eddie C. Maape Jr.',
    position: 'Municipal Agriculturist',
    department: 'Office of the Municipal Agriculture',
    initials: 'EM'
  };

  const coordinators = [
    {
      name: 'Milay Yañez',
      position: 'Rice Program Coordinator',
      department: 'Rice Production',
      initials: 'MY'
    },
    {
      name: 'Calvin Arevalo',
      position: 'Corn Program Coordinator',
      department: 'Corn Production',
      initials: 'CA'
    },
    {
      name: 'Kriza Obradas-Guigayoma',
      position: 'High Value Crops Coordinator',
      department: 'Crop Diversification',
      initials: 'KO'
    },
    {
      name: 'John Paul Ceasar Lacandula',
      position: 'Livestock Program Coordinator',
      department: 'Livestock Development',
      initials: 'JL'
    },
    {
      name: 'Cindy Quimanhan',
      position: 'Fisheries Program Coordinator',
      department: 'Fisheries Development',
      initials: 'CQ'
    },
    {
      name: 'Mailyn Quiblat',
      position: 'YPDO Coordinator',
      department: 'Youth & Professional Development',
      initials: 'MQ'
    }
  ];

  const values = [
    {
      title: 'Integrity',
      description: 'Upholding transparency and ethical standards in all our operations',
      color: '#10b981'
    },
    {
      title: 'Service Excellence',
      description: 'Delivering quality programs with dedication and professionalism',
      color: '#3b82f6'
    },
    {
      title: 'Innovation',
      description: 'Embracing modern agricultural technologies and best practices',
      color: '#8b5cf6'
    },
    {
      title: 'Sustainability',
      description: 'Promoting environmentally responsible farming for future generations',
      color: '#f59e0b'
    }
  ];

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '80px 16px' }}>
      {/* Header Section */}
      <div style={{ textAlign: 'center', marginBottom: '64px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 24px',
            marginBottom: '28px',
            borderRadius: '50px',
            backgroundColor: '#f0fdf4',
            border: '1.5px solid #86efac',
            color: '#166534',
            fontSize: '14px',
            fontWeight: 600,
            letterSpacing: '0.5px',
            textTransform: 'uppercase'
          }}
        >
          <Users size={18} />
          Our Leadership
        </div>
        
        <h1
          style={{
            fontSize: window.innerWidth > 768 ? '3.5rem' : '2.5rem',
            fontWeight: 800,
            color: '#0f172a',
            marginBottom: '20px',
            letterSpacing: '-0.03em',
            lineHeight: 1.1
          }}
        >
          Municipal Agriculture Office
        </h1>
        
        <p
          style={{
            fontSize: '1.125rem',
            color: '#475569',
            maxWidth: '750px',
            margin: '0 auto',
            lineHeight: 1.7,
            fontWeight: 400
          }}
        >
          Distinguished professionals dedicated to advancing agricultural development and rural prosperity in Opol, Misamis Oriental
        </p>
      </div>

      {/* Main Staff Photo - Full Width Professional */}
      <div
        style={{
          marginLeft: '-16px',
          marginRight: '-16px',
          marginBottom: '96px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)'
        }}
      >
        <div
          style={{
            width: '100%',
            height: '650px',
            backgroundImage: 'url(/static/images/overview/group-picture-staff.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center 15%',
            position: 'relative',
            filter: 'brightness(1.02) contrast(1.08)'
          }}
        >
          {/* Professional Gradient Overlay */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(15, 23, 42, 0.85) 0%, rgba(15, 23, 42, 0.4) 40%, rgba(15, 23, 42, 0.1) 70%, transparent 100%)'
            }}
          />
          
          {/* Side Vignette */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0, 0, 0, 0.15) 100%)'
            }}
          />
          
          {/* Top Border Accent */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, transparent 0%, #10b981 50%, transparent 100%)'
            }}
          />
          
          {/* Content */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '56px 48px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: '60px',
                height: '3px',
                background: '#10b981',
                marginBottom: '28px',
                borderRadius: '2px'
              }}
            />
            
            <h2
              style={{
                fontSize: window.innerWidth > 768 ? '3.25rem' : '2.25rem',
                color: 'white',
                fontWeight: 700,
                marginBottom: '18px',
                textShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
                letterSpacing: '-0.02em',
                lineHeight: 1.15
              }}
            >
              Municipal Agriculture Office
            </h2>
            
            <p
              style={{
                fontSize: window.innerWidth > 768 ? '1.375rem' : '1.125rem',
                color: 'rgba(255, 255, 255, 0.95)',
                maxWidth: '850px',
                margin: '0 auto',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.6)',
                lineHeight: 1.75,
                fontWeight: 400
              }}
            >
              Committed to excellence in public service, advancing sustainable agriculture, and fostering economic growth through innovative programs and community partnerships in Opol, Misamis Oriental
            </p>
          </div>
          
          {/* Bottom Border Accent */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, transparent 0%, #10b981 50%, transparent 100%)'
            }}
          />
        </div>
      </div>

      {/* Municipal Agriculturist - Featured */}
      <div style={{ marginBottom: '80px' }}>
        <div
          style={{
            textAlign: 'center',
            marginBottom: '40px'
          }}
        >
          <h2
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: '12px',
              letterSpacing: '-0.02em'
            }}
          >
            Municipal Agriculture Office of Opol 
          </h2> 
          <div
            style={{
              width: '80px',
              height: '3px',
              background: '#10b981',
              margin: '0 auto'
            }}
          />
        </div>
        
        <div
          style={{
            maxWidth: '600px',
            margin: '0 auto',
            padding: '48px',
            borderRadius: '20px',
            border: '2px solid #e2e8f0',
            backgroundColor: 'white',
            boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.08)',
            textAlign: 'center',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-6px)';
            e.currentTarget.style.boxShadow = '0 20px 40px -10px rgba(16, 185, 129, 0.15)';
            e.currentTarget.style.borderColor = '#10b981';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 10px 30px -5px rgba(0, 0, 0, 0.08)';
            e.currentTarget.style.borderColor = '#e2e8f0';
          }}
        >
          <div
            style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 28px',
              fontSize: '2.5rem',
              fontWeight: 700,
              border: '4px solid #f0fdf4',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)'
            }}
          >
            EM
          </div>
          
          <h3
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: '8px',
              letterSpacing: '-0.01em'
            }}
          >
            {municipalAgriculturist.name}
          </h3>
          
          <p
            style={{
              fontSize: '1.125rem',
              color: '#10b981',
              fontWeight: 600,
              marginBottom: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            {municipalAgriculturist.position}
          </p>
          
          <p
            style={{
              fontSize: '0.95rem',
              color: '#64748b',
              fontWeight: 500
            }}
          >
            {municipalAgriculturist.department}
          </p>
        </div>
      </div>

      {/* Program Coordinators */}
      <div style={{ marginBottom: '96px' }}>
        <div
          style={{
            textAlign: 'center',
            marginBottom: '48px'
          }}
        >
          <h2
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: '12px',
              letterSpacing: '-0.02em'
            }}
          >
            Program Coordinators
          </h2>
          <div
            style={{
              width: '80px',
              height: '3px',
              background: '#10b981',
              margin: '0 auto'
            }}
          />
        </div>
        
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: window.innerWidth > 1024 ? 'repeat(3, 1fr)' : window.innerWidth > 640 ? 'repeat(2, 1fr)' : '1fr',
            gap: '28px'
          }}
        >
          {coordinators.map((coordinator, index) => (
            <div
              key={index}
              style={{
                padding: '36px 28px',
                borderRadius: '16px',
                border: '1.5px solid #e2e8f0',
                backgroundColor: 'white',
                textAlign: 'center',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px -8px rgba(16, 185, 129, 0.12)';
                e.currentTarget.style.borderColor = '#10b981';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }}
            >
              <div
                style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  backgroundColor: '#059669',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 24px',
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  border: '3px solid #f0fdf4',
                  boxShadow: '0 3px 10px rgba(16, 185, 129, 0.15)'
                }}
              >
                {coordinator.initials}
              </div>
              
              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '8px',
                  letterSpacing: '-0.01em'
                }}
              >
                {coordinator.name}
              </h3>
              
              <p
                style={{
                  fontSize: '0.95rem',
                  color: '#10b981',
                  fontWeight: 600,
                  marginBottom: '6px'
                }}
              >
                {coordinator.position}
              </p>
              
              <p
                style={{
                  fontSize: '0.875rem',
                  color: '#64748b',
                  fontWeight: 500
                }}
              >
                {coordinator.department}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Core Values */}
      <div
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: '24px',
          padding: '64px 40px',
          border: '1.5px solid #e2e8f0'
        }}
      >
        <div
          style={{
            textAlign: 'center',
            marginBottom: '48px'
          }}
        >
          <h2
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: '12px',
              letterSpacing: '-0.02em'
            }}
          >
            Our Core Values
          </h2>
          <div
            style={{
              width: '80px',
              height: '3px',
              background: '#10b981',
              margin: '0 auto'
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: window.innerWidth > 1024 ? 'repeat(4, 1fr)' : window.innerWidth > 640 ? 'repeat(2, 1fr)' : '1fr',
            gap: '28px'
          }}
        >
          {values.map((value, index) => (
            <div
              key={index}
              style={{
                textAlign: 'center',
                padding: '32px 24px',
                borderRadius: '16px',
                backgroundColor: 'white',
                border: '1.5px solid #e2e8f0',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px -8px rgba(0, 0, 0, 0.1)';
                e.currentTarget.style.borderColor = value.color;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  backgroundColor: `${value.color}12`,
                  border: `2px solid ${value.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px'
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    backgroundColor: value.color
                  }}
                />
              </div>
              
              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  marginBottom: '10px',
                  letterSpacing: '-0.01em'
                }}
              >
                {value.title}
              </h3>
              
              <p
                style={{
                  fontSize: '0.9rem',
                  color: '#64748b',
                  lineHeight: 1.6,
                  fontWeight: 400
                }}
              >
                {value.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Mission Statement */}
      <div
        style={{
          marginTop: '64px',
          padding: '48px 40px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          color: 'white',
          textAlign: 'center',
          boxShadow: '0 20px 40px -10px rgba(16, 185, 129, 0.25)'
        }}
      >
        <div
          style={{
            width: '60px',
            height: '3px',
            background: 'rgba(255, 255, 255, 0.5)',
            margin: '0 auto 24px'
          }}
        />
        
        <h3
          style={{
            fontSize: '1.75rem',
            fontWeight: 700,
            marginBottom: '20px',
            letterSpacing: '-0.01em'
          }}
        >
          Our Mission
        </h3>
        
        <p
          style={{
            fontSize: '1.125rem',
            maxWidth: '900px',
            margin: '0 auto',
            opacity: 0.95,
            lineHeight: 1.8,
            fontWeight: 400
          }}
        >
          To provide exemplary agricultural services and programs that enhance food security, promote sustainable farming practices, and improve the socio-economic well-being of farming communities in Opol, Misamis Oriental through innovation, collaboration, and dedicated public service.
        </p>
      </div>
    </div>
  );
};

export default StaffSection;