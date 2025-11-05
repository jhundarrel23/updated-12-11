import { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { formatSmartDate } from '../../utils/dateUtils';

const useDashboardData = () => {
  const [programs, setPrograms] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const transformProgram = (program) => {
    // Calculate distributed and pending counts
    const distributed = program.beneficiaries?.reduce((total, beneficiary) => {
      return total + (beneficiary.items?.filter(item => item.status === 'distributed').length || 0);
    }, 0) || 0;
    
    const pending = program.beneficiaries?.reduce((total, beneficiary) => {
      return total + (beneficiary.items?.filter(item => item.status === 'pending').length || 0);
    }, 0) || 0;
    
    const totalBeneficiaries = program.beneficiaries?.length || 0;
    
    // Determine program color based on status
    const getColorClass = (status) => {
      switch (status) {
        case 'ongoing':
          return 'from-emerald-400 to-emerald-600';
        case 'pending':
          return 'from-blue-400 to-blue-600';
        case 'completed':
          return 'from-purple-400 to-purple-600';
        default:
          return 'from-gray-400 to-gray-600';
      }
    };
    
    // Determine program icon based on title/description
    const getIcon = (title, description) => {
      const text = (title + ' ' + description).toLowerCase();
      if (text.includes('rice') || text.includes('seed')) return '🌾';
      if (text.includes('livestock') || text.includes('cattle') || text.includes('vaccination')) return '🐄';
      if (text.includes('equipment') || text.includes('tool') || text.includes('machinery')) return '🚜';
      if (text.includes('fertilizer')) return '🌱';
      if (text.includes('pesticide')) return '🧪';
      return '📦';
    };
    
    return {
      id: program.id,
      title: program.title,
      description: program.description,
      startDate: formatSmartDate(program.start_date),
      endDate: formatSmartDate(program.end_date),
      status: program.status,
      approvalStatus: program.approval_status,
      barangay: program.beneficiaries?.[0]?.beneficiary?.barangay || 'Multiple',
      municipality: program.beneficiaries?.[0]?.beneficiary?.municipality || 'Multiple',
      province: program.beneficiaries?.[0]?.beneficiary?.province || 'Multiple',
      totalBeneficiaries,
      distributed,
      pending,
      color: getColorClass(program.status),
      icon: getIcon(program.title, program.description),
      createdBy: program.creator?.fname + ' ' + program.creator?.lname || 'Unknown',
      approvedBy: program.approver?.fname + ' ' + program.approver?.lname || null,
      approvedAt: program.approved_at ? formatSmartDate(program.approved_at) : null
    };
  };

  const transformBeneficiary = (beneficiary) => {
    // Get first two letters of name for avatar
    const name = beneficiary.beneficiary?.user?.fname + ' ' + beneficiary.beneficiary?.user?.lname || 'Unknown';
    const avatar = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    // Transform items
    const items = beneficiary.items?.map(item => ({
      id: item.id,
      name: item.item_name || item.inventory?.item_name || 'Unknown Item',
      quantity: item.quantity,
      unit: item.unit || item.inventory?.unit || 'pcs',
      value: item.total_value || (item.unit_value * item.quantity) || 0
    })) || [];
    
    // Determine status based on items
    const hasDistributedItems = items.some(item => item.status === 'distributed');
    const hasPendingItems = items.some(item => item.status === 'pending');
    const status = hasDistributedItems && !hasPendingItems ? 'distributed' : 'pending';
    
    return {
      id: beneficiary.id,
      name,
      rsbsaNumber: beneficiary.beneficiary?.rsbsa_number || 'N/A',
      barangay: beneficiary.beneficiary?.barangay || 'Unknown',
      municipality: beneficiary.beneficiary?.municipality || 'Unknown',
      province: beneficiary.beneficiary?.province || 'Unknown',
      region: beneficiary.beneficiary?.region || 'Unknown',
      contactNumber: beneficiary.beneficiary?.contact_number || 'N/A',
      emergencyContactNumber: beneficiary.beneficiary?.emergency_contact_number || 'N/A',
      birthDate: beneficiary.beneficiary?.birth_date ? formatSmartDate(beneficiary.beneficiary.birth_date) : 'N/A',
      sex: beneficiary.beneficiary?.sex || 'N/A',
      civilStatus: beneficiary.beneficiary?.civil_status || 'N/A',
      highestEducation: beneficiary.beneficiary?.highest_education || 'N/A',
      isPwd: beneficiary.beneficiary?.is_pwd || false,
      isHouseholdHead: beneficiary.beneficiary?.is_household_head || false,
      householdHeadName: beneficiary.beneficiary?.household_head_name || 'N/A',
      dataSource: beneficiary.beneficiary?.data_source || 'N/A',
      verifiedAt: beneficiary.beneficiary?.verified_at ? formatSmartDate(beneficiary.beneficiary.verified_at) : null,
      items,
      status,
      avatar
    };
  };

  const fetchPrograms = async () => {
    try {
      const response = await axiosInstance.get('/api/subsidy-programs/');
      const programsData = response.data.data || response.data || [];
      
      const transformedPrograms = programsData.map(transformProgram);
      setPrograms(transformedPrograms);
    } catch (error) {
      console.error('Error fetching programs:', error);
      setError('Failed to fetch programs');
    }
  };

  const fetchBeneficiaries = async () => {
    try {
      // Get coordinator's assigned beneficiaries - using the correct route
      const response = await axiosInstance.get('/api/rsbsa/coordinator-beneficiaries/my-beneficiaries');
      const beneficiariesData = response.data.data || response.data || [];
      
      const transformedBeneficiaries = beneficiariesData.map(transformBeneficiary);
      setBeneficiaries(transformedBeneficiaries);
    } catch (error) {
      console.error('Error fetching beneficiaries:', error);
      // Don't set error for beneficiaries, just log it and use empty array
      console.log('Using empty beneficiaries array due to API error');
      setBeneficiaries([]);
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        fetchPrograms(),
        fetchBeneficiaries(),
      ]);
    } catch (error) {
      setError('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    await fetchAllData();
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  return {
    programs,
    beneficiaries,
    loading,
    error,
    refreshData,
    refetchPrograms: fetchPrograms,
    refetchBeneficiaries: fetchBeneficiaries,
  };
};

export default useDashboardData;
