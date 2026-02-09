# from flask import Flask, request, jsonify, render_template, session, redirect, url_for
# from flask_cors import CORS
# import firebase_admin
# from firebase_admin import credentials, firestore
# from datetime import datetime, timedelta
# import uuid
# from werkzeug.security import generate_password_hash, check_password_hash
# from config import Config
# import firebase_admin
# from firebase_admin import credentials
#
# # cred = credentials.Certificate("firebase-config.json")
# # firebase_admin.initialize_app(cred)
# app = Flask(__name__)
# app.config.from_object(Config)
# CORS(app)
#
# # Initialize Firebase
# cred = credentials.Certificate("firebase-config.json")
# firebase_admin.initialize_app(cred)
# db = firestore.client()
#
# # Services data
# SERVICES = [
#     {"id": "web-dev", "name": "Web Development", "description": "Full-stack web application development",
#      "duration": 60},
#     {"id": "backend-api", "name": "Backend API", "description": "REST API development and integration", "duration": 45},
#     {"id": "devops", "name": "DevOps & CI/CD", "description": "Deployment automation and infrastructure",
#      "duration": 90},
#     {"id": "cloud", "name": "Cloud Solutions", "description": "AWS, Azure, GCP consulting and setup", "duration": 60},
#     {"id": "mobile", "name": "Mobile Development", "description": "iOS and Android app development", "duration": 75},
#     {"id": "consulting", "name": "Technical Consulting", "description": "Architecture and technical guidance",
#      "duration": 30}
# ]
#
#
# # Helper functions
# def login_required(f):
#     def decorated_function(*args, **kwargs):
#         if 'user_id' not in session:
#             return redirect(url_for('login'))
#         return f(*args, **kwargs)
#
#     decorated_function.__name__ = f.__name__
#     return decorated_function
#
#
# def admin_required(f):
#     def decorated_function(*args, **kwargs):
#         if 'user_id' not in session or not session.get('is_admin', False):
#             return jsonify({'error': 'Admin access required'}), 403
#         return f(*args, **kwargs)
#
#     decorated_function.__name__ = f.__name__
#     return decorated_function
#
#
# # Routes
# @app.route('/')
# def home():
#     if 'user_id' not in session:
#         return redirect(url_for('login'))
#     return render_template('home.html', user=session)
#
#
# @app.route('/login', methods=['GET', 'POST'])
# def login():
#     if request.method == 'GET':
#         return render_template('login.html')
#
#     data = request.get_json()
#     email = data.get('email')
#     password = data.get('password')
#
#     if not email or not password:
#         return jsonify({'error': 'Email and password required'}), 400
#
#     # Check user in Firestore
#     users_ref = db.collection('users')
#     query = users_ref.where('email', '==', email).limit(1)
#     docs = query.stream()
#
#     user_doc = None
#     for doc in docs:
#         user_doc = doc
#         break
#
#     if user_doc and check_password_hash(user_doc.to_dict()['password'], password):
#         user_data = user_doc.to_dict()
#         session['user_id'] = user_doc.id
#         session['email'] = user_data['email']
#         session['name'] = user_data['name']
#         session['is_admin'] = user_data.get('is_admin', False)
#         return jsonify({'success': True, 'redirect': url_for('home')})
#
#     return jsonify({'error': 'Invalid credentials'}), 401
#
#
# @app.route('/register', methods=['POST'])
# def register():
#     data = request.get_json()
#     name = data.get('name')
#     email = data.get('email')
#     password = data.get('password')
#
#     if not all([name, email, password]):
#         return jsonify({'error': 'All fields required'}), 400
#
#     # Check if user exists
#     users_ref = db.collection('users')
#     query = users_ref.where('email', '==', email).limit(1)
#     existing = list(query.stream())
#
#     if existing:
#         return jsonify({'error': 'User already exists'}), 400
#
#     # Create user
#     user_data = {
#         'name': name,
#         'email': email,
#         'password': generate_password_hash(password),
#         'is_admin': False,
#         'created_at': datetime.now()
#     }
#
#     users_ref.add(user_data)
#     return jsonify({'success': True})
#
#
# @app.route('/logout')
# def logout():
#     session.clear()
#     return redirect(url_for('login'))
#
#
# @app.route('/booking')
# @login_required
# def booking():
#     return render_template('booking.html', services=SERVICES)
#
#
# @app.route('/dashboard')
# @login_required
# def dashboard():
#     return render_template('dashboard.html')
#
#
# @app.route('/admin')
# @login_required
# def admin():
#     if not session.get('is_admin', False):
#         return redirect(url_for('home'))
#     return render_template('admin.html')
#
#
# # API Routes
# @app.route('/api/services', methods=['GET'])
# def get_services():
#     return jsonify(SERVICES)
#
#
# @app.route('/api/available-slots', methods=['GET'])
# def get_available_slots():
#     date = request.args.get('date')
#     service_id = request.args.get('service_id')
#
#     if not date or not service_id:
#         return jsonify({'error': 'Date and service_id required'}), 400
#
#     # Get service duration
#     service = next((s for s in SERVICES if s['id'] == service_id), None)
#     if not service:
#         return jsonify({'error': 'Invalid service'}), 400
#
#     # Generate time slots (9 AM to 5 PM)
#     base_slots = []
#     start_time = datetime.strptime(f"{date} 09:00", "%Y-%m-%d %H:%M")
#     end_time = datetime.strptime(f"{date} 17:00", "%Y-%m-%d %H:%M")
#
#     current = start_time
#     while current < end_time:
#         base_slots.append(current.strftime("%H:%M"))
#         current += timedelta(minutes=30)
#
#     # Check existing bookings for the date
#     bookings_ref = db.collection('bookings')
#     query = bookings_ref.where('date', '==', date).where('status', '==', 'confirmed')
#     booked_slots = []
#
#     for doc in query.stream():
#         booking = doc.to_dict()
#         booked_slots.append(booking['time'])
#
#     # Filter available slots
#     available_slots = [slot for slot in base_slots if slot not in booked_slots]
#
#     return jsonify(available_slots)
#
#
# @app.route('/api/bookings', methods=['POST'])
# @login_required
# def create_booking():
#     data = request.get_json()
#
#     required_fields = ['service_id', 'date', 'time', 'full_name', 'email', 'mobile', 'description']
#     if not all(field in data for field in required_fields):
#         return jsonify({'error': 'Missing required fields'}), 400
#
#     # Check if slot is still available
#     bookings_ref = db.collection('bookings')
#     query = bookings_ref.where('date', '==', data['date']).where('time', '==', data['time']).where('status', '==',
#                                                                                                    'confirmed')
#     existing = list(query.stream())
#
#     if existing:
#         return jsonify({'error': 'Time slot no longer available'}), 400
#
#     # Create booking
#     booking_id = str(uuid.uuid4())[:8].upper()
#     service = next((s for s in SERVICES if s['id'] == data['service_id']), None)
#
#     booking_data = {
#         'booking_id': booking_id,
#         'user_id': session['user_id'],
#         'service_id': data['service_id'],
#         'service_name': service['name'] if service else '',
#         'date': data['date'],
#         'time': data['time'],
#         'full_name': data['full_name'],
#         'email': data['email'],
#         'mobile': data['mobile'],
#         'description': data['description'],
#         'status': 'confirmed',
#         'created_at': datetime.now()
#     }
#
#     bookings_ref.add(booking_data)
#
#     return jsonify({
#         'success': True,
#         'booking_id': booking_id,
#         'message': 'Booking confirmed successfully'
#     })
#
#
# @app.route('/api/my-bookings', methods=['GET'])
# @login_required
# def get_my_bookings():
#     bookings_ref = db.collection('bookings')
#     query = bookings_ref.where('user_id', '==', session['user_id']).order_by('created_at',
#                                                                              direction=firestore.Query.DESCENDING)
#
#     bookings = []
#     for doc in query.stream():
#         booking = doc.to_dict()
#         booking['id'] = doc.id
#         bookings.append(booking)
#
#     return jsonify(bookings)
#
#
# @app.route('/api/admin/bookings', methods=['GET'])
# @admin_required
# def get_all_bookings():
#     bookings_ref = db.collection('bookings')
#     query = bookings_ref.order_by('created_at', direction=firestore.Query.DESCENDING)
#
#     bookings = []
#     for doc in query.stream():
#         booking = doc.to_dict()
#         booking['id'] = doc.id
#         bookings.append(booking)
#
#     return jsonify(bookings)
#
#
# @app.route('/api/admin/bookings/<booking_id>/status', methods=['PUT'])
# @admin_required
# def update_booking_status(booking_id):
#     data = request.get_json()
#     new_status = data.get('status')
#
#     if new_status not in ['confirmed', 'cancelled', 'completed']:
#         return jsonify({'error': 'Invalid status'}), 400
#
#     # Find and update booking
#     bookings_ref = db.collection('bookings')
#     query = bookings_ref.where('booking_id', '==', booking_id).limit(1)
#
#     for doc in query.stream():
#         doc.reference.update({'status': new_status})
#         return jsonify({'success': True})
#
#     return jsonify({'error': 'Booking not found'}), 404
#
#
# if __name__ == '__main__':
#     app.run(debug=True)



from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from flask_cors import CORS
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import timedelta
import uuid

import firebase_admin
from firebase_admin import credentials, firestore

from config import Config

# -------------------- APP SETUP --------------------
app = Flask(__name__)
app.config.from_object(Config)
app.permanent_session_lifetime = timedelta(days=1)
CORS(app)

# -------------------- FIREBASE INIT (SAFE) --------------------
if not firebase_admin._apps:
    cred = credentials.Certificate("firebase-config.json")
    firebase_admin.initialize_app(cred)

db = firestore.client()

# -------------------- SERVICES --------------------
SERVICES = [
    {"id": "web-dev", "name": "Web Development", "description": "Full-stack web apps", "duration": 60},
    {"id": "backend-api", "name": "Backend API", "description": "REST APIs", "duration": 45},
    {"id": "devops", "name": "DevOps & CI/CD", "description": "CI/CD pipelines", "duration": 90},
    {"id": "cloud", "name": "Cloud Solutions", "description": "AWS / GCP / Azure", "duration": 60},
    {"id": "mobile", "name": "Mobile Development", "description": "Android / iOS", "duration": 75},
    {"id": "consulting", "name": "Tech Consulting", "description": "Architecture guidance", "duration": 30}
]

# -------------------- DECORATORS --------------------
def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return wrapper


def admin_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get('is_admin'):
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return wrapper

# -------------------- AUTH ROUTES --------------------
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')

    data = request.get_json() or request.form
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Missing credentials'}), 400

    users = db.collection('users').where('email', '==', email).limit(1).stream()

    for user in users:
        user_data = user.to_dict()
        if check_password_hash(user_data['password'], password):
            session.permanent = True
            session['user_id'] = user.id
            session['email'] = user_data['email']
            session['name'] = user_data['name']
            session['is_admin'] = user_data.get('is_admin', False)
            return jsonify({'success': True, 'redirect': url_for('home')})

    return jsonify({'error': 'Invalid email or password'}), 401


@app.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not all([name, email, password]):
        return jsonify({'error': 'All fields required'}), 400

    if list(db.collection('users').where('email', '==', email).stream()):
        return jsonify({'error': 'User already exists'}), 400

    db.collection('users').add({
        'name': name,
        'email': email,
        'password': generate_password_hash(password),
        'is_admin': False,
        'created_at': firestore.SERVER_TIMESTAMP
    })

    return jsonify({'success': True})


@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

# -------------------- PAGES --------------------
@app.route('/')
@login_required
def home():
    return render_template('home.html', user=session)


@app.route('/booking')
@login_required
def booking():
    return render_template('booking.html', services=SERVICES)


@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html')


@app.route('/admin')
@login_required
def admin():
    if not session.get('is_admin'):
        return redirect(url_for('home'))
    return render_template('admin.html')

# -------------------- API --------------------
@app.route('/api/services')
def services():
    return jsonify(SERVICES)


@app.route('/api/available-slots')
def available_slots():
    date = request.args.get('date')
    if not date:
        return jsonify({'error': 'Date required'}), 400

    base_slots = [f"{h:02d}:{m:02d}" for h in range(9, 17) for m in (0, 30)]

    booked = [
        b.to_dict()['time']
        for b in db.collection('bookings')
        .where('date', '==', date)
        .where('status', '==', 'confirmed')
        .stream()
    ]

    return jsonify([s for s in base_slots if s not in booked])


@app.route('/api/bookings', methods=['POST'])
@login_required
def create_booking():
    data = request.get_json() or {}

    required = ['service_id', 'date', 'time', 'full_name', 'mobile', 'description']
    if not all(data.get(k) for k in required):
        return jsonify({'error': 'Missing fields'}), 400

    # Slot check
    if list(db.collection('bookings')
            .where('date', '==', data['date'])
            .where('time', '==', data['time'])
            .where('status', '==', 'confirmed')
            .stream()):
        return jsonify({'error': 'Slot already booked'}), 400

    service = next(s for s in SERVICES if s['id'] == data['service_id'])
    booking_id = str(uuid.uuid4())[:8].upper()

    db.collection('bookings').add({
        'booking_id': booking_id,
        'user_id': session['user_id'],
        'service_id': service['id'],
        'service_name': service['name'],
        'date': data['date'],
        'time': data['time'],
        'full_name': data['full_name'],
        'email': session['email'],
        'mobile': data['mobile'],
        'description': data['description'],
        'status': 'confirmed',
        'created_at': firestore.SERVER_TIMESTAMP
    })

    return jsonify({'success': True, 'booking_id': booking_id})


@app.route('/api/my-bookings')
@login_required
def my_bookings():
    bookings = []
    for doc in db.collection('bookings').where('user_id', '==', session['user_id']).stream():
        b = doc.to_dict()
        b['id'] = doc.id
        bookings.append(b)

    bookings.sort(key=lambda x: x.get('created_at', 0), reverse=True)
    return jsonify(bookings)


@app.route('/api/admin/bookings')
@admin_required
def admin_bookings():
    bookings = []
    for doc in db.collection('bookings').stream():
        b = doc.to_dict()
        b['id'] = doc.id
        bookings.append(b)

    bookings.sort(key=lambda x: x.get('created_at', 0), reverse=True)
    return jsonify(bookings)


@app.route('/api/admin/bookings/<booking_id>', methods=['PUT'])
@admin_required
def update_booking(booking_id):
    status = request.get_json().get('status')
    if status not in ['confirmed', 'completed', 'cancelled']:
        return jsonify({'error': 'Invalid status'}), 400

    for doc in db.collection('bookings').where('booking_id', '==', booking_id).stream():
        doc.reference.update({'status': status})
        return jsonify({'success': True})

    return jsonify({'error': 'Booking not found'}), 404

# -------------------- RUN --------------------
if __name__ == '__main__':
    app.run(debug=True)
