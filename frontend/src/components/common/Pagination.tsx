import { IonButton } from '@ionic/react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination = ({ currentPage, totalPages, onPageChange }: PaginationProps) => {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <IonButton
        fill="outline"
        size="small"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Previous
      </IonButton>

      {pages.map((page) => (
        <IonButton
          key={page}
          fill={page === currentPage ? 'solid' : 'outline'}
          size="small"
          onClick={() => onPageChange(page)}
        >
          {page}
        </IonButton>
      ))}

      <IonButton
        fill="outline"
        size="small"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next
      </IonButton>
    </div>
  );
};

export default Pagination;
