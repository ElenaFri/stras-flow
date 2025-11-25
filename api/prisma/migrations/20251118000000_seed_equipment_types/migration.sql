-- Insérer les types d'équipement par défaut
INSERT OR IGNORE INTO EquipmentType (name, description, sizes) VALUES 
  ('Glissières béton armé', '60 cm de large – Longueur de 2 mètres ou 1 mètre', '["2m","1m"]'),
  ('Blocs de béton', '0,6m x 0,6m x 1m ou 0,6m x 0,6m x 2,5m', '["0.6x0.6x1m","0.6x0.6x2.5m"]'),
  ('Barrières Vauban', 'Barrières de 2 mètres', '["2m"]'),
  ('Barrières Héras', 'Barrières de 3,5 mètres — avec voile d''occultation', '["3.5m"]'),
  ('Obstacles', 'Largeur : 0,95m à 1,05m', '["0.95m","1.05m"]'),
  ('Engins de blocage', 'Longueurs : 8m / 9,35m / 9,5m / 11m / 16m', '["8m","9.35m","9.5m","11m","16m"]');
