import Badge from '../common/Badge';

interface LeaveStatusBadgeProps {
  status: string;
}

const statusColors: Record<string, 'green' | 'red' | 'yellow' | 'gray'> = {
  approved: 'green',
  rejected: 'red',
  pending: 'yellow',
  cancelled: 'gray',
};

const LeaveStatusBadge = ({ status }: LeaveStatusBadgeProps) => {
  return <Badge text={status.charAt(0).toUpperCase() + status.slice(1)} color={statusColors[status] || 'gray'} />;
};

export default LeaveStatusBadge;
