import { useEffect, useState } from 'react';

const EMPTY_ROOM = {
  roomNumber: '',
  roomType: 'Single',
  pricePerNight: '',
  capacity: '',
  amenities: '',
  status: 'Available',
};

const EMPTY_CUSTOMER = {
  customerName: '',
  email: '',
  phone: '',
  address: '',
  idProofType: 'Aadhaar',
};

const EMPTY_BOOKING = {
  roomId: '',
  customerId: '',
  checkInDate: '',
  checkOutDate: '',
  numberOfGuests: '1',
  bookingStatus: 'Confirmed',
};

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export default function App() {
  const [tab, setTab] = useState('rooms');
  const [rooms, setRooms] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [roomForm, setRoomForm] = useState(EMPTY_ROOM);
  const [customerForm, setCustomerForm] = useState(EMPTY_CUSTOMER);
  const [bookingForm, setBookingForm] = useState(EMPTY_BOOKING);

  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [editingBookingId, setEditingBookingId] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const clearAlerts = () => {
    setMessage('');
    setError('');
  };

  const loadAll = async () => {
    try {
      const [roomData, customerData, bookingData] = await Promise.all([
        apiRequest('/api/rooms'),
        apiRequest('/api/customers'),
        apiRequest('/api/bookings'),
      ]);
      setRooms(roomData);
      setCustomers(customerData);
      setBookings(bookingData);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // --- Rooms ---
  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    const payload = {
      roomNumber: roomForm.roomNumber.trim(),
      roomType: roomForm.roomType,
      pricePerNight: Number(roomForm.pricePerNight),
      capacity: Number(roomForm.capacity),
      amenities: roomForm.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      status: roomForm.status,
    };
    try {
      await apiRequest(editingRoomId ? `/api/rooms/${editingRoomId}` : '/api/rooms', {
        method: editingRoomId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(editingRoomId ? 'Room updated successfully' : 'Room added successfully');
      setRoomForm(EMPTY_ROOM);
      setEditingRoomId(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const editRoom = (room) => {
    clearAlerts();
    setEditingRoomId(room._id);
    setRoomForm({
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      pricePerNight: room.pricePerNight,
      capacity: room.capacity,
      amenities: (room.amenities || []).join(', '),
      status: room.status,
    });
  };

  const deleteRoom = async (id) => {
    clearAlerts();
    try {
      await apiRequest(`/api/rooms/${id}`, { method: 'DELETE' });
      setMessage('Room deleted successfully');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // --- Customers ---
  const handleCustomerSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    try {
      await apiRequest(
        editingCustomerId ? `/api/customers/${editingCustomerId}` : '/api/customers',
        {
          method: editingCustomerId ? 'PUT' : 'POST',
          body: JSON.stringify(customerForm),
        }
      );
      setMessage(
        editingCustomerId ? 'Customer updated successfully' : 'Customer registered successfully'
      );
      setCustomerForm(EMPTY_CUSTOMER);
      setEditingCustomerId(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const editCustomer = (customer) => {
    clearAlerts();
    setEditingCustomerId(customer._id);
    setCustomerForm({
      customerName: customer.customerName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      idProofType: customer.idProofType,
    });
  };

  const deleteCustomer = async (id) => {
    clearAlerts();
    try {
      await apiRequest(`/api/customers/${id}`, { method: 'DELETE' });
      setMessage('Customer deleted successfully');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // --- Bookings ---
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    const payload = {
      ...bookingForm,
      numberOfGuests: Number(bookingForm.numberOfGuests),
    };
    try {
      await apiRequest(
        editingBookingId ? `/api/bookings/${editingBookingId}` : '/api/bookings',
        {
          method: editingBookingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      );
      setMessage(
        editingBookingId ? 'Booking updated successfully' : 'Booking created successfully'
      );
      setBookingForm(EMPTY_BOOKING);
      setEditingBookingId(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const editBooking = (booking) => {
    clearAlerts();
    setEditingBookingId(booking._id);
    setBookingForm({
      roomId: booking.roomId?._id || '',
      customerId: booking.customerId?._id || '',
      checkInDate: booking.checkInDate ? booking.checkInDate.slice(0, 10) : '',
      checkOutDate: booking.checkOutDate ? booking.checkOutDate.slice(0, 10) : '',
      numberOfGuests: String(booking.numberOfGuests),
      bookingStatus: booking.bookingStatus,
    });
  };

  const cancelBooking = async (id) => {
    clearAlerts();
    try {
      await apiRequest(`/api/bookings/${id}/cancel`, { method: 'PUT' });
      setMessage('Booking cancelled successfully');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteBooking = async (id) => {
    clearAlerts();
    try {
      await apiRequest(`/api/bookings/${id}`, { method: 'DELETE' });
      setMessage('Booking deleted successfully');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h1>Hotel Room Booking Management System</h1>

      <div className="tabs">
        <button
          type="button"
          className={tab === 'rooms' ? '' : 'secondary'}
          onClick={() => {
            clearAlerts();
            setTab('rooms');
          }}
        >
          Rooms ({rooms.length})
        </button>
        <button
          type="button"
          className={tab === 'customers' ? '' : 'secondary'}
          onClick={() => {
            clearAlerts();
            setTab('customers');
          }}
        >
          Customers ({customers.length})
        </button>
        <button
          type="button"
          className={tab === 'bookings' ? '' : 'secondary'}
          onClick={() => {
            clearAlerts();
            setTab('bookings');
          }}
        >
          Bookings ({bookings.length})
        </button>
      </div>

      {message && <p className="msg success">{message}</p>}
      {error && <p className="msg error">{error}</p>}

      {tab === 'rooms' && (
        <>
          <form className="room-form" onSubmit={handleRoomSubmit}>
            <h2>{editingRoomId ? 'Edit Room' : 'Add Room'}</h2>
            <div className="grid">
              <input
                type="text"
                placeholder="Room Number (e.g. 101)"
                value={roomForm.roomNumber}
                onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                required
              />
              <select
                value={roomForm.roomType}
                onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
              >
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Deluxe">Deluxe</option>
              </select>
              <input
                type="number"
                placeholder="Price Per Night"
                min="0"
                value={roomForm.pricePerNight}
                onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: e.target.value })}
                required
              />
              <input
                type="number"
                placeholder="Capacity (Guests)"
                min="1"
                value={roomForm.capacity}
                onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Amenities (Wi-Fi, AC, TV)"
                value={roomForm.amenities}
                onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value })}
              />
              <select
                value={roomForm.status}
                onChange={(e) => setRoomForm({ ...roomForm, status: e.target.value })}
              >
                <option value="Available">Available</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="submit">{editingRoomId ? 'Update Room' : 'Add Room'}</button>
              {editingRoomId && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setEditingRoomId(null);
                    setRoomForm(EMPTY_ROOM);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-box">
            <h2>All Rooms ({rooms.length})</h2>
            {rooms.length === 0 ? (
              <p className="empty">No rooms added yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Room No.</th>
                    <th>Type</th>
                    <th>Price/Night</th>
                    <th>Capacity</th>
                    <th>Amenities</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr key={room._id}>
                      <td>{room.roomNumber}</td>
                      <td>{room.roomType}</td>
                      <td>₹{room.pricePerNight}</td>
                      <td>{room.capacity}</td>
                      <td>{room.amenities?.length ? room.amenities.join(', ') : '-'}</td>
                      <td>
                        <span className={`badge ${room.status.toLowerCase()}`}>{room.status}</span>
                      </td>
                      <td className="actions">
                        <button type="button" className="secondary" onClick={() => editRoom(room)}>
                          Edit
                        </button>
                        <button type="button" className="danger" onClick={() => deleteRoom(room._id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {tab === 'customers' && (
        <>
          <form className="room-form" onSubmit={handleCustomerSubmit}>
            <h2>{editingCustomerId ? 'Edit Customer' : 'Register Customer'}</h2>
            <div className="grid">
              <input
                type="text"
                placeholder="Customer Full Name"
                value={customerForm.customerName}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, customerName: e.target.value })
                }
                required
              />
              <input
                type="email"
                placeholder="Email Address"
                value={customerForm.email}
                onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Phone Number"
                value={customerForm.phone}
                onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Address"
                value={customerForm.address}
                onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                required
              />
              <select
                value={customerForm.idProofType}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, idProofType: e.target.value })
                }
              >
                <option value="Aadhaar">Aadhaar</option>
                <option value="Passport">Passport</option>
                <option value="Driving Licence">Driving Licence</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="submit">
                {editingCustomerId ? 'Update Customer' : 'Register Customer'}
              </button>
              {editingCustomerId && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setEditingCustomerId(null);
                    setCustomerForm(EMPTY_CUSTOMER);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-box">
            <h2>All Customers ({customers.length})</h2>
            {customers.length === 0 ? (
              <p className="empty">No customers registered yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>ID Proof</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer._id}>
                      <td>{customer.customerName}</td>
                      <td>{customer.email}</td>
                      <td>{customer.phone}</td>
                      <td>{customer.address}</td>
                      <td>{customer.idProofType}</td>
                      <td className="actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => editCustomer(customer)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => deleteCustomer(customer._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {tab === 'bookings' && (
        <>
          <form className="room-form" onSubmit={handleBookingSubmit}>
            <h2>{editingBookingId ? 'Edit Booking' : 'Create Room Booking'}</h2>
            <div className="grid">
              <select
                value={bookingForm.roomId}
                onChange={(e) => setBookingForm({ ...bookingForm, roomId: e.target.value })}
                required
              >
                <option value="">Select Room</option>
                {rooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    Room {room.roomNumber} ({room.roomType} - ₹{room.pricePerNight}, Cap:{' '}
                    {room.capacity}, {room.status})
                  </option>
                ))}
              </select>

              <select
                value={bookingForm.customerId}
                onChange={(e) => setBookingForm({ ...bookingForm, customerId: e.target.value })}
                required
              >
                <option value="">Select Customer</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.customerName} ({customer.phone})
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={bookingForm.checkInDate}
                onChange={(e) => setBookingForm({ ...bookingForm, checkInDate: e.target.value })}
                required
              />

              <input
                type="date"
                value={bookingForm.checkOutDate}
                onChange={(e) => setBookingForm({ ...bookingForm, checkOutDate: e.target.value })}
                required
              />

              <input
                type="number"
                placeholder="Number of Guests"
                min="1"
                value={bookingForm.numberOfGuests}
                onChange={(e) => setBookingForm({ ...bookingForm, numberOfGuests: e.target.value })}
                required
              />

              <select
                value={bookingForm.bookingStatus}
                onChange={(e) => setBookingForm({ ...bookingForm, bookingStatus: e.target.value })}
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div className="form-actions">
              <button type="submit">
                {editingBookingId ? 'Update Booking' : 'Create Booking'}
              </button>
              {editingBookingId && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setEditingBookingId(null);
                    setBookingForm(EMPTY_BOOKING);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-box">
            <h2>All Bookings ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <p className="empty">No bookings yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Customer</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Guests</th>
                    <th>Total Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking._id}>
                      <td>{booking.roomId ? `Room ${booking.roomId.roomNumber}` : '-'}</td>
                      <td>{booking.customerId ? booking.customerId.customerName : '-'}</td>
                      <td>{new Date(booking.checkInDate).toLocaleDateString()}</td>
                      <td>{new Date(booking.checkOutDate).toLocaleDateString()}</td>
                      <td>{booking.numberOfGuests}</td>
                      <td>₹{booking.totalAmount}</td>
                      <td>
                        <span
                          className={`badge ${booking.bookingStatus.toLowerCase()}`}
                        >
                          {booking.bookingStatus}
                        </span>
                      </td>
                      <td className="actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => editBooking(booking)}
                        >
                          Edit
                        </button>
                        {booking.bookingStatus !== 'Cancelled' && (
                          <button
                            type="button"
                            className="danger"
                            onClick={() => cancelBooking(booking._id)}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          className="danger"
                          onClick={() => deleteBooking(booking._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
