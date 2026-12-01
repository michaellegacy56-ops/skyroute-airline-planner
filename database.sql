CREATE TABLE IF NOT EXISTS airports (
  code VARCHAR(3) PRIMARY KEY,
  city VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS flights (
  id BIGSERIAL PRIMARY KEY,
  from_code VARCHAR(3) NOT NULL REFERENCES airports(code),
  to_code VARCHAR(3) NOT NULL REFERENCES airports(code),
  airline VARCHAR(100) NOT NULL,
  flight_number VARCHAR(20) NOT NULL,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0)
);

INSERT INTO airports (code, city, country) VALUES
('ACC','Accra','Ghana'),
('DXB','Dubai','United Arab Emirates'),
('LHR','London','United Kingdom'),
('DOH','Doha','Qatar'),
('IST','Istanbul','Türkiye'),
('NBO','Nairobi','Kenya'),
('CDG','Paris','France'),
('KMS','Kumasi','Ghana'),
('TML','Tamale','Ghana'),
('LOS','Lagos','Nigeria'),
('ABJ','Abidjan','Côte d’Ivoire'),
('TAK','Takoradi','Ghana'),
('NYI','Sunyani','Ghana'),
('HO','Ho','Ghana'),
('WAI','Wa','Ghana')
ON CONFLICT (code) DO NOTHING;

INSERT INTO flights (from_code,to_code,airline,flight_number,price,duration_minutes)
SELECT v.from_code, v.to_code, v.airline, v.flight_number, v.price, v.duration_minutes
FROM (VALUES
('ACC','DXB','Emirates','EK 788',420.00,420),
('ACC','DOH','Qatar Airways','QR 1424',390.00,435),
('ACC','IST','Turkish Airlines','TK 630',450.00,390),
('ACC','NBO','Kenya Airways','KQ 509',310.00,330),
('DXB','LHR','Emirates','EK 1',380.00,450),
('DXB','CDG','Emirates','EK 75',350.00,435),
('DOH','LHR','Qatar Airways','QR 7',350.00,420),
('DOH','CDG','Qatar Airways','QR 39',315.00,420),
('IST','LHR','Turkish Airlines','TK 1983',220.00,240),
('IST','CDG','Turkish Airlines','TK 1821',190.00,225),
('NBO','DXB','Kenya Airways','KQ 310',260.00,300),
('NBO','DOH','Qatar Airways','QR 1336',280.00,300),
('CDG','LHR','Air France','AF 1680',95.00,80),
('LHR','ACC','British Airways','BA 81',510.00,390),
('LHR','DXB','British Airways','BA 107',400.00,420),
('DXB','ACC','Emirates','EK 787',415.00,435),
('DOH','ACC','Qatar Airways','QR 1423',375.00,450),
('IST','ACC','Turkish Airlines','TK 629',440.00,405),
('LHR','IST','Turkish Airlines','TK 1984',215.00,230),
('CDG','ACC','Air France','AF 932',480.00,390),
('ACC','KMS','Ghana Airways (Demo)','GA 101',85.00,55),
('KMS','ACC','Ghana Airways (Demo)','GA 102',82.00,55),
('ACC','TML','Ghana Airways (Demo)','GA 205',110.00,75),
('TML','ACC','Ghana Airways (Demo)','GA 206',108.00,75),
('ACC','LOS','Ghana Airways (Demo)','GA 410',245.00,95),
('LOS','ACC','Ghana Airways (Demo)','GA 411',240.00,95),
('LOS','ABJ','Africa World Airlines','AW 221',145.00,85),
('ABJ','ACC','Africa World Airlines','AW 222',155.00,80),
('ABJ','DOH','Qatar Airways','QR 1428',390.00,510),
('LOS','DOH','Qatar Airways','QR 1430',410.00,500),
('ACC','TAK','Africa World Airlines','AW 301',72.00,50),
('TAK','ACC','Africa World Airlines','AW 302',70.00,50),
('ACC','NYI','Ghana Airways (Demo)','GA 301',68.00,45),
('NYI','ACC','Ghana Airways (Demo)','GA 302',68.00,45),
('ACC','HO','Ghana Airways (Demo)','GA 303',75.00,55),
('HO','ACC','Ghana Airways (Demo)','GA 304',75.00,55),
('ACC','WAI','Ghana Airways (Demo)','GA 305',125.00,90),
('WAI','ACC','Ghana Airways (Demo)','GA 306',125.00,90)
) AS v(from_code,to_code,airline,flight_number,price,duration_minutes)
WHERE NOT EXISTS (
  SELECT 1 FROM flights f
  WHERE f.from_code = v.from_code AND f.to_code = v.to_code AND f.flight_number = v.flight_number
);
