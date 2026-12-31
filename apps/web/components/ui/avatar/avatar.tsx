import AvatarCore from "./avatar-core";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { AvatarProps } from "./types";
import { avatarVariants } from "./constants";
import { cn } from "~/utils/cn";

function Avatar({
  src,
  alt,
  fallback,
  fallbackClassName,
  size,
  className,
  ...props
}: AvatarProps) {
  return (
    <AvatarCore className={cn(avatarVariants({ size, className }))} {...props}>
      <ConditionalContainer conditional={Boolean(src)}>
        <AvatarCore.Image src={src} alt={alt} />
      </ConditionalContainer>
      <AvatarCore.Fallback className={fallbackClassName}>
        {fallback}
      </AvatarCore.Fallback>
    </AvatarCore>
  );
}

export default Avatar;
