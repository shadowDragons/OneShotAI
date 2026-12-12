-- 创建AI搜索使用量跟踪表
CREATE TABLE IF NOT EXISTS public.ai_search_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  search_count INTEGER NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_user_date UNIQUE (user_id, date)
);

-- 为用户ID和日期创建索引
CREATE INDEX IF NOT EXISTS idx_ai_search_usage_user_id ON public.ai_search_usage (user_id);
CREATE INDEX IF NOT EXISTS idx_ai_search_usage_date ON public.ai_search_usage (date);

-- 添加RLS策略
ALTER TABLE public.ai_search_usage ENABLE ROW LEVEL SECURITY;

-- 只允许用户查看自己的记录
CREATE POLICY select_own_usage ON public.ai_search_usage
  FOR SELECT USING (auth.uid() = user_id);

-- 只允许用户创建自己的记录
CREATE POLICY insert_own_usage ON public.ai_search_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 只允许用户更新自己的记录
CREATE POLICY update_own_usage ON public.ai_search_usage
  FOR UPDATE USING (auth.uid() = user_id);

-- 创建触发器函数，在更新时更新时间戳
CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建更新触发器
CREATE TRIGGER trigger_update_ai_search_usage_timestamp
BEFORE UPDATE ON public.ai_search_usage
FOR EACH ROW
EXECUTE FUNCTION public.update_timestamp(); 