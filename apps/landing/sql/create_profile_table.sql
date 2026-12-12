-- Create the character_profile table in the public schema
CREATE TABLE public.profile (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT (now() AT TIME ZONE 'UTC')
);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_profile_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = (now() AT TIME ZONE 'UTC');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically update the updated_at column
CREATE TRIGGER update_profile_updated_at
BEFORE UPDATE ON public.profile
FOR EACH ROW
EXECUTE FUNCTION update_profile_updated_at();

-- Create a function to automatically add a profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_profile() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profile (
    id, 
    email, 
    name,
    created_at, 
    updated_at
  )
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    (now() AT TIME ZONE 'UTC'),
    (now() AT TIME ZONE 'UTC')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to call the handle_new_profile function on signup
CREATE TRIGGER on_auth_profile_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();

-- Add RLS (Row Level Security) policies
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;


-- 读取权限：用户只能读取自己的数据
CREATE POLICY read_own_profile ON public.profile
FOR SELECT
USING (auth.uid() = id);

-- 更新权限：用户只能更新自己的数据
CREATE POLICY update_own_profile ON public.profile
FOR UPDATE
USING (auth.uid() = id);

-- 插入权限：用户只能插入自己的数据
CREATE POLICY insert_own_profile ON public.profile
FOR INSERT
WITH CHECK (auth.uid() = id);

-- 删除权限：用户只能删除自己的数据
CREATE POLICY delete_own_profile ON public.profile
FOR DELETE
USING (auth.uid() = id);

-- 为服务角色添加完整的CRUD权限
CREATE POLICY service_role_manage_all_profile ON public.profile
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
