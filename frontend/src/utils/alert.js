import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

const alert = {
    success: (title, text) => {
        return MySwal.fire({
            icon: 'success',
            title: title,
            text: text,
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#10b981',
            customClass: {
                popup: 'border border-slate-700 rounded-2xl shadow-xl'
            }
        });
    },
    error: (title, text) => {
        return MySwal.fire({
            icon: 'error',
            title: title,
            text: text,
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#ef4444',
            customClass: {
                popup: 'border border-slate-700 rounded-2xl shadow-xl'
            }
        });
    },
    confirm: (title, text, confirmButtonText = 'Sí, continuar') => {
        return MySwal.fire({
            icon: 'warning',
            title: title,
            text: text,
            showCancelButton: true,
            confirmButtonText: confirmButtonText,
            cancelButtonText: 'Cancelar',
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#f59e0b',
            cancelButtonColor: '#64748b',
            customClass: {
                popup: 'border border-slate-700 rounded-2xl shadow-xl'
            }
        });
    },
    loading: (title, text) => {
        MySwal.fire({
            title: title,
            text: text,
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            },
            background: '#1e293b',
            color: '#fff',
            customClass: {
                popup: 'border border-slate-700 rounded-2xl shadow-xl'
            }
        });
    },
    close: () => {
        MySwal.close();
    }
};

export default alert;
