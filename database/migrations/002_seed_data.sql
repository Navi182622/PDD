-- Insert Default System Categories (user_id is NULL)
INSERT INTO public.categories (name, type, icon) VALUES
('Salary', 'income', 'briefcase'),
('Freelance', 'income', 'laptop'),
('Food & Dining', 'expense', 'restaurant'),
('Transportation', 'expense', 'directions_car'),
('Utilities', 'expense', 'bolt'),
('Entertainment', 'expense', 'movie'),
('Shopping', 'expense', 'shopping_bag')
ON CONFLICT DO NOTHING;
